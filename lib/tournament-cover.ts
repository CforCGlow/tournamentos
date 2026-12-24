export const coverLimit = 2 * 1024 * 1024;
export const coverTypes = ["image/jpeg", "image/png", "image/webp"];

// The fragment stays in the banner field and never reaches the storage server.
export function coverFocus(url: string | null) {
  const coordinates = url?.match(/#focus=(\d{1,3}),(\d{1,3})$/);
  return coordinates
    ? { x: Math.min(100, Number(coordinates[1])), y: Math.min(100, Number(coordinates[2])) }
    : { x: 50, y: 50 };
}

export function coverPosition(url: string) {
  const { x, y } = coverFocus(url);
  return x + "% " + y + "%";
}
