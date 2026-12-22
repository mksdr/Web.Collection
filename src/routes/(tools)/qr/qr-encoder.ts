export type EccLevel = 'L' | 'M' | 'Q' | 'H';
export type QrMode = 'numeric' | 'alphanumeric' | 'byte';
export type MaskPattern = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7;
export type MaskChoice = 'auto' | MaskPattern;

export type ModuleRole =
	'finder' | 'separator' | 'timing' | 'alignment' | 'format' | 'version' | 'dark' | 'data' | 'ecc';

export interface MaskEvaluation {
	mask: MaskPattern;
	total: number;
	rule1: number;
	rule2: number;
	rule3: number;
	rule4: number;
}

export interface QrEncodeOptions {
	ecc?: EccLevel;
	mask?: MaskChoice;
}

export interface QrEncodeResult {
	version: number;
	size: number;
	ecc: EccLevel;
	mode: QrMode;
	byteLength: number;
	dataCodewords: number;
	eccCodewords: number;
	autoMask: MaskPattern;
	appliedMask: MaskPattern;
	maskScores: readonly MaskEvaluation[];
	modules: readonly (readonly boolean[])[];
	roles: readonly (readonly ModuleRole[])[];
}

export class QrCapacityError extends Error {
	constructor(message = '입력 내용이 현재 오류 정정 레벨의 최대 용량을 초과했습니다.') {
		super(message);
		this.name = 'QrCapacityError';
	}
}

const ALPHANUMERIC_CHARSET = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ $%*+-./:';

const ECC_FORMAT_BITS: Record<EccLevel, number> = {
	L: 1,
	M: 0,
	Q: 3,
	H: 2
};

// ISO/IEC 18004 Table 9: ECC codewords per block for versions 1..40 (index 0 unused)
const ECC_CODEWORDS_PER_BLOCK: Record<EccLevel, readonly number[]> = {
	L: [
		-1, 7, 10, 15, 20, 26, 18, 20, 24, 30, 18, 20, 24, 26, 30, 22, 24, 28, 30, 28, 28, 28, 28, 30,
		30, 26, 28, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30
	],
	M: [
		-1, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24, 28, 28, 26, 26, 26, 26, 28, 28,
		28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28
	],
	Q: [
		-1, 13, 22, 18, 26, 18, 24, 18, 22, 20, 24, 28, 26, 24, 20, 30, 24, 28, 28, 26, 30, 28, 30, 30,
		30, 30, 28, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30
	],
	H: [
		-1, 17, 28, 22, 16, 22, 28, 26, 26, 24, 28, 24, 28, 22, 24, 24, 30, 28, 28, 26, 28, 30, 24, 30,
		30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30
	]
};

// ISO/IEC 18004 Table 9: Number of ECC blocks for versions 1..40 (index 0 unused)
const NUM_ERROR_CORRECTION_BLOCKS: Record<EccLevel, readonly number[]> = {
	L: [
		-1, 1, 1, 1, 1, 1, 2, 2, 2, 2, 4, 4, 4, 4, 4, 6, 6, 6, 6, 7, 8, 8, 9, 9, 10, 12, 12, 12, 13, 14,
		15, 16, 17, 18, 19, 19, 20, 21, 22, 24, 25
	],
	M: [
		-1, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10, 10, 11, 13, 14, 16, 17, 17, 18, 20, 21, 23,
		25, 26, 28, 29, 31, 33, 35, 37, 38, 40, 43, 45, 47, 49
	],
	Q: [
		-1, 1, 1, 2, 2, 4, 4, 6, 6, 8, 8, 8, 10, 12, 16, 12, 17, 16, 18, 21, 20, 23, 23, 25, 27, 29, 34,
		34, 35, 38, 40, 43, 45, 48, 51, 53, 56, 59, 62, 65, 68
	],
	H: [
		-1, 1, 1, 2, 4, 4, 4, 5, 6, 8, 8, 11, 11, 16, 16, 18, 16, 19, 21, 25, 25, 25, 34, 30, 32, 35,
		37, 40, 42, 45, 48, 51, 54, 57, 60, 63, 66, 70, 74, 77, 81
	]
};

const ALL_MASKS: readonly MaskPattern[] = [0, 1, 2, 3, 4, 5, 6, 7];

function getNumRawDataModules(version: number): number {
	let result = (16 * version + 128) * version + 64;
	if (version >= 2) {
		const numAlign = Math.floor(version / 7) + 2;
		result -= (25 * numAlign - 10) * numAlign - 55;
		if (version >= 7) {
			result -= 36;
		}
	}
	return result;
}

function getNumDataCodewords(version: number, ecc: EccLevel): number {
	return (
		Math.floor(getNumRawDataModules(version) / 8) -
		ECC_CODEWORDS_PER_BLOCK[ecc][version] * NUM_ERROR_CORRECTION_BLOCKS[ecc][version]
	);
}

function getCharCountBitLength(mode: QrMode, version: number): number {
	const rangeIndex = version <= 9 ? 0 : version <= 26 ? 1 : 2;
	if (mode === 'numeric') return [10, 12, 14][rangeIndex];
	if (mode === 'alphanumeric') return [9, 11, 13][rangeIndex];
	return [8, 16, 16][rangeIndex];
}

function selectMode(text: string): QrMode {
	if (text.length > 0 && /^[0-9]+$/.test(text)) {
		return 'numeric';
	}
	if (text.length > 0 && /^[0-9A-Z $%*+\-./:]+$/.test(text)) {
		return 'alphanumeric';
	}
	return 'byte';
}

function appendBits(buffer: number[], value: number, length: number): void {
	for (let i = length - 1; i >= 0; i -= 1) {
		buffer.push((value >>> i) & 1);
	}
}

function encodePayloadBits(
	text: string,
	mode: QrMode,
	utf8Bytes: Uint8Array
): { modeIndicator: number; charCount: number; dataBits: number[] } {
	const dataBits: number[] = [];

	if (mode === 'numeric') {
		for (let i = 0; i < text.length; i += 3) {
			const chunk = text.slice(i, i + 3);
			const bitLen = chunk.length === 3 ? 10 : chunk.length === 2 ? 7 : 4;
			appendBits(dataBits, Number.parseInt(chunk, 10), bitLen);
		}
		return { modeIndicator: 0b0001, charCount: text.length, dataBits };
	}

	if (mode === 'alphanumeric') {
		for (let i = 0; i < text.length; i += 2) {
			const first = ALPHANUMERIC_CHARSET.indexOf(text[i]);
			if (i + 1 < text.length) {
				const second = ALPHANUMERIC_CHARSET.indexOf(text[i + 1]);
				appendBits(dataBits, first * 45 + second, 11);
			} else {
				appendBits(dataBits, first, 6);
			}
		}
		return { modeIndicator: 0b0010, charCount: text.length, dataBits };
	}

	for (const byte of utf8Bytes) {
		appendBits(dataBits, byte, 8);
	}
	return { modeIndicator: 0b0100, charCount: utf8Bytes.length, dataBits };
}

function reedSolomonMultiply(x: number, y: number): number {
	let result = 0;
	for (let i = 7; i >= 0; i -= 1) {
		result = (result << 1) ^ ((result >>> 7) * 0x11d);
		result ^= ((y >>> i) & 1) * x;
	}
	return result;
}

function reedSolomonComputeDivisor(degree: number): Uint8Array {
	const result = new Uint8Array(degree);
	result[degree - 1] = 1;
	let root = 1;
	for (let i = 0; i < degree; i += 1) {
		for (let j = 0; j < degree; j += 1) {
			result[j] = reedSolomonMultiply(result[j], root);
			if (j + 1 < degree) {
				result[j] ^= result[j + 1];
			}
		}
		root = reedSolomonMultiply(root, 0x02);
	}
	return result;
}

function reedSolomonComputeRemainder(data: Uint8Array, divisor: Uint8Array): Uint8Array {
	const result = new Uint8Array(divisor.length);
	for (const byte of data) {
		const factor = byte ^ result[0];
		result.copyWithin(0, 1);
		result[result.length - 1] = 0;
		for (let i = 0; i < divisor.length; i += 1) {
			result[i] ^= reedSolomonMultiply(divisor[i], factor);
		}
	}
	return result;
}

function addEccAndInterleave(
	dataCodewords: Uint8Array,
	version: number,
	ecc: EccLevel
): { codewords: Uint8Array; dataCodewordCount: number; eccCodewordCount: number } {
	const numBlocks = NUM_ERROR_CORRECTION_BLOCKS[ecc][version];
	const blockEccLen = ECC_CODEWORDS_PER_BLOCK[ecc][version];
	const rawCodewords = Math.floor(getNumRawDataModules(version) / 8);
	const numShortBlocks = numBlocks - (rawCodewords % numBlocks);
	const shortBlockLen = Math.floor(rawCodewords / numBlocks);

	const dataBlocks: Uint8Array[] = [];
	const eccBlocks: Uint8Array[] = [];
	const divisor = reedSolomonComputeDivisor(blockEccLen);

	let offset = 0;
	for (let i = 0; i < numBlocks; i += 1) {
		const blockDataLen = shortBlockLen - blockEccLen + (i < numShortBlocks ? 0 : 1);
		const blockData = dataCodewords.subarray(offset, offset + blockDataLen);
		offset += blockDataLen;
		dataBlocks.push(blockData);
		eccBlocks.push(reedSolomonComputeRemainder(blockData, divisor));
	}

	const result = new Uint8Array(rawCodewords);
	let cursor = 0;
	const maxDataLen = shortBlockLen - blockEccLen + 1;
	for (let i = 0; i < maxDataLen; i += 1) {
		for (let blockIdx = 0; blockIdx < numBlocks; blockIdx += 1) {
			if (i < dataBlocks[blockIdx].length) {
				result[cursor] = dataBlocks[blockIdx][i];
				cursor += 1;
			}
		}
	}

	for (let i = 0; i < blockEccLen; i += 1) {
		for (let blockIdx = 0; blockIdx < numBlocks; blockIdx += 1) {
			result[cursor] = eccBlocks[blockIdx][i];
			cursor += 1;
		}
	}

	return {
		codewords: result,
		dataCodewordCount: dataCodewords.length,
		eccCodewordCount: numBlocks * blockEccLen
	};
}

function getAlignmentPatternPositions(version: number): number[] {
	if (version === 1) return [];
	const numAlign = Math.floor(version / 7) + 2;
	const step = version === 32 ? 26 : Math.ceil((version * 4 + 4) / (numAlign * 2 - 2)) * 2;
	const positions = [6];
	for (let pos = version * 4 + 10; positions.length < numAlign; pos -= step) {
		positions.splice(1, 0, pos);
	}
	return positions;
}

function createFunctionPatternGrid(version: number): {
	size: number;
	modules: boolean[][];
	roles: (ModuleRole | null)[][];
} {
	const size = version * 4 + 17;
	const modules: boolean[][] = Array.from({ length: size }, () =>
		Array.from({ length: size }, () => false)
	);
	const roles: (ModuleRole | null)[][] = Array.from({ length: size }, () =>
		Array.from({ length: size }, () => null)
	);

	const setFunctionModule = (row: number, col: number, isDark: boolean, role: ModuleRole) => {
		if (row < 0 || row >= size || col < 0 || col >= size) return;
		modules[row][col] = isDark;
		roles[row][col] = role;
	};

	// Timing patterns
	for (let i = 0; i < size; i += 1) {
		setFunctionModule(6, i, i % 2 === 0, 'timing');
		setFunctionModule(i, 6, i % 2 === 0, 'timing');
	}

	// Finder patterns + 1-module white separators
	const drawFinder = (centerRow: number, centerCol: number) => {
		for (let dy = -4; dy <= 4; dy += 1) {
			for (let dx = -4; dx <= 4; dx += 1) {
				const dist = Math.max(Math.abs(dx), Math.abs(dy));
				const row = centerRow + dy;
				const col = centerCol + dx;
				if (row < 0 || row >= size || col < 0 || col >= size) continue;
				if (dist === 4) {
					setFunctionModule(row, col, false, 'separator');
				} else {
					setFunctionModule(row, col, dist !== 2, 'finder');
				}
			}
		}
	};

	drawFinder(3, 3);
	drawFinder(3, size - 4);
	drawFinder(size - 4, 3);

	// Alignment patterns
	const alignPositions = getAlignmentPatternPositions(version);
	const numAlign = alignPositions.length;
	for (let i = 0; i < numAlign; i += 1) {
		for (let j = 0; j < numAlign; j += 1) {
			const overlapsFinder =
				(i === 0 && j === 0) || (i === 0 && j === numAlign - 1) || (i === numAlign - 1 && j === 0);
			if (overlapsFinder) continue;

			const centerRow = alignPositions[i];
			const centerCol = alignPositions[j];
			for (let dy = -2; dy <= 2; dy += 1) {
				for (let dx = -2; dx <= 2; dx += 1) {
					const dist = Math.max(Math.abs(dx), Math.abs(dy));
					setFunctionModule(centerRow + dy, centerCol + dx, dist !== 1, 'alignment');
				}
			}
		}
	}

	// Reserve format info strips + fixed dark module
	for (let i = 0; i <= 5; i += 1) {
		setFunctionModule(i, 8, false, 'format');
		setFunctionModule(8, i, false, 'format');
	}
	setFunctionModule(7, 8, false, 'format');
	setFunctionModule(8, 8, false, 'format');
	setFunctionModule(8, 7, false, 'format');
	for (let i = 0; i < 8; i += 1) {
		setFunctionModule(8, size - 1 - i, false, 'format');
	}
	for (let i = 0; i < 7; i += 1) {
		setFunctionModule(size - 7 + i, 8, false, 'format');
	}
	setFunctionModule(size - 8, 8, true, 'dark');

	// Version info (versions 7..40)
	if (version >= 7) {
		let rem = version;
		for (let i = 0; i < 12; i += 1) {
			rem = (rem << 1) ^ ((rem >>> 11) * 0x1f25);
		}
		const versionBits = (version << 12) | rem;
		for (let i = 0; i < 18; i += 1) {
			const isDark = ((versionBits >>> i) & 1) !== 0;
			const a = size - 11 + (i % 3);
			const b = Math.floor(i / 3);
			setFunctionModule(a, b, isDark, 'version');
			setFunctionModule(b, a, isDark, 'version');
		}
	}

	return { size, modules, roles };
}

function drawCodewords(
	size: number,
	modules: boolean[][],
	roles: (ModuleRole | null)[][],
	codewords: Uint8Array,
	dataBitCount: number
): ModuleRole[][] {
	let bitIndex = 0;
	const totalBits = codewords.length * 8;

	for (let right = size - 1; right >= 1; right -= 2) {
		if (right === 6) right = 5;
		const upward = ((right + 1) & 2) === 0;
		for (let vert = 0; vert < size; vert += 1) {
			const row = upward ? size - 1 - vert : vert;
			for (let j = 0; j < 2; j += 1) {
				const col = right - j;
				if (roles[row][col] !== null) continue;

				const isDark =
					bitIndex < totalBits
						? ((codewords[bitIndex >>> 3] >>> (7 - (bitIndex & 7))) & 1) !== 0
						: false;
				modules[row][col] = isDark;
				roles[row][col] = bitIndex < dataBitCount ? 'data' : 'ecc';
				bitIndex += 1;
			}
		}
	}

	return roles as ModuleRole[][];
}

function shouldFlipMask(mask: MaskPattern, row: number, col: number): boolean {
	switch (mask) {
		case 0:
			return (row + col) % 2 === 0;
		case 1:
			return row % 2 === 0;
		case 2:
			return col % 3 === 0;
		case 3:
			return (row + col) % 3 === 0;
		case 4:
			return (Math.floor(row / 2) + Math.floor(col / 3)) % 2 === 0;
		case 5:
			return ((row * col) % 2) + ((row * col) % 3) === 0;
		case 6:
			return (((row * col) % 2) + ((row * col) % 3)) % 2 === 0;
		case 7:
			return (((row + col) % 2) + ((row * col) % 3)) % 2 === 0;
	}
}

function writeFormatBits(modules: boolean[][], ecc: EccLevel, mask: MaskPattern): void {
	const size = modules.length;
	const data = (ECC_FORMAT_BITS[ecc] << 3) | mask;
	let rem = data;
	for (let i = 0; i < 10; i += 1) {
		rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
	}
	const bits = ((data << 10) | rem) ^ 0x5412;

	for (let i = 0; i <= 5; i += 1) {
		modules[i][8] = ((bits >>> i) & 1) !== 0;
	}
	modules[7][8] = ((bits >>> 6) & 1) !== 0;
	modules[8][8] = ((bits >>> 7) & 1) !== 0;
	modules[8][7] = ((bits >>> 8) & 1) !== 0;
	for (let i = 9; i < 15; i += 1) {
		modules[8][14 - i] = ((bits >>> i) & 1) !== 0;
	}

	for (let i = 0; i < 8; i += 1) {
		modules[8][size - 1 - i] = ((bits >>> i) & 1) !== 0;
	}
	for (let i = 8; i < 15; i += 1) {
		modules[size - 15 + i][8] = ((bits >>> i) & 1) !== 0;
	}
}

function applyMask(
	baseModules: readonly (readonly boolean[])[],
	roles: readonly (readonly ModuleRole[])[],
	ecc: EccLevel,
	mask: MaskPattern
): boolean[][] {
	const size = baseModules.length;
	const masked: boolean[][] = Array.from({ length: size }, (_, row) =>
		Array.from({ length: size }, (__, col) => {
			const role = roles[row][col];
			const isDataRegion = role === 'data' || role === 'ecc';
			const value = baseModules[row][col];
			return isDataRegion && shouldFlipMask(mask, row, col) ? !value : value;
		})
	);
	writeFormatBits(masked, ecc, mask);
	return masked;
}

function countFinderLikePatterns(line: readonly boolean[]): number {
	let matches = 0;
	const n = line.length;
	for (let i = 0; i <= n - 11; i += 1) {
		const forward =
			line[i] &&
			!line[i + 1] &&
			line[i + 2] &&
			line[i + 3] &&
			line[i + 4] &&
			!line[i + 5] &&
			line[i + 6] &&
			!line[i + 7] &&
			!line[i + 8] &&
			!line[i + 9] &&
			!line[i + 10];
		const backward =
			!line[i] &&
			!line[i + 1] &&
			!line[i + 2] &&
			!line[i + 3] &&
			line[i + 4] &&
			!line[i + 5] &&
			line[i + 6] &&
			line[i + 7] &&
			line[i + 8] &&
			!line[i + 9] &&
			line[i + 10];
		if (forward) matches += 1;
		if (backward) matches += 1;
	}
	return matches;
}

function evaluateMaskPenalty(
	modules: readonly (readonly boolean[])[],
	mask: MaskPattern
): MaskEvaluation {
	const size = modules.length;
	let rule1 = 0;
	let rule2 = 0;
	let rule3 = 0;

	// Rule 1 & Rule 3 across rows
	for (let r = 0; r < size; r += 1) {
		const row = modules[r];
		let runColor = row[0];
		let runLen = 1;
		for (let c = 1; c < size; c += 1) {
			if (row[c] === runColor) {
				runLen += 1;
			} else {
				if (runLen >= 5) rule1 += 3 + (runLen - 5);
				runColor = row[c];
				runLen = 1;
			}
		}
		if (runLen >= 5) rule1 += 3 + (runLen - 5);
		rule3 += countFinderLikePatterns(row) * 40;
	}

	// Rule 1 & Rule 3 across columns
	const colLine: boolean[] = Array.from({ length: size }, () => false);
	for (let c = 0; c < size; c += 1) {
		for (let r = 0; r < size; r += 1) {
			colLine[r] = modules[r][c];
		}
		let runColor = colLine[0];
		let runLen = 1;
		for (let r = 1; r < size; r += 1) {
			if (colLine[r] === runColor) {
				runLen += 1;
			} else {
				if (runLen >= 5) rule1 += 3 + (runLen - 5);
				runColor = colLine[r];
				runLen = 1;
			}
		}
		if (runLen >= 5) rule1 += 3 + (runLen - 5);
		rule3 += countFinderLikePatterns(colLine) * 40;
	}

	// Rule 2: 2x2 blocks of identical color
	for (let r = 0; r < size - 1; r += 1) {
		for (let c = 0; c < size - 1; c += 1) {
			const color = modules[r][c];
			if (
				modules[r][c + 1] === color &&
				modules[r + 1][c] === color &&
				modules[r + 1][c + 1] === color
			) {
				rule2 += 3;
			}
		}
	}

	// Rule 4: dark module ratio balance
	let darkCount = 0;
	for (let r = 0; r < size; r += 1) {
		for (let c = 0; c < size; c += 1) {
			if (modules[r][c]) darkCount += 1;
		}
	}
	const darkPercent = (darkCount * 100) / (size * size);
	const rule4 = Math.floor(Math.abs(darkPercent - 50) / 5) * 10;

	return {
		mask,
		total: rule1 + rule2 + rule3 + rule4,
		rule1,
		rule2,
		rule3,
		rule4
	};
}

export function encodeQr(text: string, options: QrEncodeOptions = {}): QrEncodeResult {
	const ecc: EccLevel = options.ecc ?? 'M';
	const maskChoice: MaskChoice = options.mask ?? 'auto';
	const utf8Bytes = new TextEncoder().encode(text);
	const mode = selectMode(text);
	const encoded = encodePayloadBits(text, mode, utf8Bytes);

	let version = 0;
	let dataCapacityBytes = 0;
	for (let v = 1; v <= 40; v += 1) {
		const capBytes = getNumDataCodewords(v, ecc);
		const requiredBits = 4 + getCharCountBitLength(mode, v) + encoded.dataBits.length;
		if (requiredBits <= capBytes * 8) {
			version = v;
			dataCapacityBytes = capBytes;
			break;
		}
	}

	if (version === 0) {
		throw new QrCapacityError();
	}

	// Assemble bit stream: mode + char count + payload + terminator + pad bits + pad bytes
	const bitStream: number[] = [];
	appendBits(bitStream, encoded.modeIndicator, 4);
	appendBits(bitStream, encoded.charCount, getCharCountBitLength(mode, version));
	for (const bit of encoded.dataBits) {
		bitStream.push(bit);
	}

	const capacityBits = dataCapacityBytes * 8;
	const terminatorLen = Math.min(4, capacityBits - bitStream.length);
	appendBits(bitStream, 0, terminatorLen);

	const padToByteLen = (8 - (bitStream.length % 8)) % 8;
	appendBits(bitStream, 0, padToByteLen);

	const dataCodewords = new Uint8Array(dataCapacityBytes);
	const writtenBytes = bitStream.length / 8;
	for (let i = 0; i < writtenBytes; i += 1) {
		let byte = 0;
		for (let b = 0; b < 8; b += 1) {
			byte = (byte << 1) | bitStream[i * 8 + b];
		}
		dataCodewords[i] = byte;
	}
	for (let i = writtenBytes; i < dataCapacityBytes; i += 1) {
		dataCodewords[i] = (i - writtenBytes) % 2 === 0 ? 0xec : 0x11;
	}

	const { codewords, dataCodewordCount, eccCodewordCount } = addEccAndInterleave(
		dataCodewords,
		version,
		ecc
	);

	const { size, modules: baseModules, roles: partialRoles } = createFunctionPatternGrid(version);
	const roles = drawCodewords(size, baseModules, partialRoles, codewords, dataCodewordCount * 8);

	const maskedGrids: boolean[][][] = [];
	const maskScores: MaskEvaluation[] = [];
	let autoMask: MaskPattern = 0;
	let bestPenalty = Number.POSITIVE_INFINITY;

	for (const mask of ALL_MASKS) {
		const grid = applyMask(baseModules, roles, ecc, mask);
		const evaluation = evaluateMaskPenalty(grid, mask);
		maskedGrids.push(grid);
		maskScores.push(evaluation);
		if (evaluation.total < bestPenalty) {
			bestPenalty = evaluation.total;
			autoMask = mask;
		}
	}

	const appliedMask: MaskPattern = maskChoice === 'auto' ? autoMask : maskChoice;

	return {
		version,
		size,
		ecc,
		mode,
		byteLength: utf8Bytes.length,
		dataCodewords: dataCodewordCount,
		eccCodewords: eccCodewordCount,
		autoMask,
		appliedMask,
		maskScores,
		modules: maskedGrids[appliedMask],
		roles
	};
}
