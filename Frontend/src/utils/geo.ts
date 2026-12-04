export function convertCoordinateToPoint(latitude: number, longitude: number) {
    const x = ((longitude + 180) / 360) * 100;
    const y = ((90 - latitude) / 180) * 100;
    return { x, y };
}

export function polygonToPoints(coordinates: number[][]) {
    return coordinates
        .map(([lat, lng]) => {
            const { x, y } = convertCoordinateToPoint(lat, lng);
            return `${x},${y}`;
        })
        .join(" ");
}

export function formatTimestamp(value?: string) {
    if (!value) return "N/A";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) {
        return value;
    }
    return date.toLocaleString();
}

export function createDefaultTimestamp() {
    return new Date().toISOString();
}
