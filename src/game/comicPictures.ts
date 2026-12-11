// The pictures of the knowledge breaks, by file name. They are built with
// the rest of the app, so the service worker keeps them and a comic opens
// offline like everything else.

const FILES = import.meta.glob<string>('../assets/comics/*.png', { eager: true, import: 'default', query: '?url' })

const BY_NAME = new Map(Object.entries(FILES).map(([path, url]) => [path.slice(path.lastIndexOf('/') + 1), url]))

/** The address of a comic picture, or undefined for a name with no file. */
export function comicPicture(name: string): string | undefined {
  return BY_NAME.get(name)
}

/** The file names there are pictures for. */
export function comicPictureNames(): string[] {
  return [...BY_NAME.keys()].sort()
}
