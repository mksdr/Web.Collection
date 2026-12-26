// 모서리 세 곳에 같은 위치 검출 패턴을 사용한다.
function finder(x: number, y: number) {
	return `M${x + 3} ${y}h5a3 3 0 0 1 3 3v5a3 3 0 0 1-3 3h-5a3 3 0 0 1-3-3v-5a3 3 0 0 1 3-3z
		m0 3h5v5h-5z m1 1h3v3h-3z`;
}

export const qrIcon = [
	finder(2, 2),
	finder(19, 2),
	finder(2, 19),
	'M15 2h2v5h-2zm0 7h2v8h-6v-2h4zM2 15h5v2H2zm13 4h3v5h-3zm0 8h3v3h-3zm5-12h5v3h-5zm7 0h3v3h-3zm-7 5h4v4h-4zm7 0h3v6h-3zm-7 6h4v2h3v2h-7zm8 2h2v2h-2z'
].join(' ');
