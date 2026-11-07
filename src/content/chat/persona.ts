/** How Marcus appears in the chat window. Changes are part of the story. */
export function persona(chapter: number) {
  const revealed = chapter >= 7;
  return {
    name: revealed ? "Marcus Dunleavy" : "Marcus Hale",
    title: "Afterword Assist — Marcus " + (revealed ? "D." : "H."),
    portrait: chapter >= 6 ? "MarcusAfter" : "Marcus",
    status: chapter >= 6 ? "available" : "happy to help",
  };
}
