export function hasNonBlankText(value: string): boolean {
	return value.trim().length > 0;
}

export function isEmailAddress(value: string): boolean {
	return /^[^\s@]+@[^\s@]+$/.test(value);
}

export function isTcpPort(port: number): boolean {
	return Number.isInteger(port) && port >= 1 && port <= 65_535;
}
