import { StoryList, type Library } from "../features/news/StoryList";
export function SavedPage({ library }: { library: Library }) {
  return (
    <section className="glass">
      <StoryList rows={library.saved} library={library} showSaved />
    </section>
  );
}
