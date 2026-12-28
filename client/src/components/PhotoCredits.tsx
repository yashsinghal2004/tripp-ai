// Wikimedia photos are freely licensed but need attribution. Each file's
// Commons page lists its author and licence, so link to it.
const commonsFile = (url: string) =>
  url.match(/\/wikipedia\/commons\/(?:thumb\/)?[0-9a-f]\/[0-9a-f]{2}\/([^/?]+)/)?.[1];

export default function PhotoCredits({ urls }: { urls: string[] }) {
  const files = [...new Set(urls.map(commonsFile).filter((file) => file !== undefined))];

  if (!files.length) return null;

  return (
    <p className="mt-4 text-xs text-slate-500">
      Photos from Wikimedia Commons (author and licence):{" "}
      {files.map((file, i) => (
        <a
          key={file}
          href={`https://commons.wikimedia.org/wiki/File:${file}`}
          target="_blank"
          rel="noreferrer"
          className="mr-2 underline hover:text-slate-700"
        >
          {i + 1}
        </a>
      ))}
    </p>
  );
}
