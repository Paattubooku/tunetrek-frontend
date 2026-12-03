import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { TooltipProvider } from "@/components/ui/tooltip";
import { current, usePlayer } from "@/stores/player";
import { song } from "@/test/fixtures";
import { TrackList } from "./TrackList";

function wrap(ui: React.ReactNode) {
  return render(
    <QueryClientProvider client={new QueryClient()}>
      <TooltipProvider>
        <MemoryRouter>{ui}</MemoryRouter>
      </TooltipProvider>
    </QueryClientProvider>,
  );
}

describe("TrackList", () => {
  beforeEach(() =>
    usePlayer.setState({
      queue: [],
      index: 0,
      isPlaying: false,
      shuffle: false,
    }),
  );

  it("renders tracks and plays the clicked one with the whole list queued", () => {
    const songs = [song("a"), song("b"), song("c")];
    wrap(<TrackList songs={songs} source={{ kind: "album", id: "al" }} />);
    expect(screen.getByText("Song b")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Play Song b" }));
    const s = usePlayer.getState();
    expect(current(s)?.id).toBe("b");
    expect(s.queue).toHaveLength(3);
    expect(s.source?.id).toBe("al");
  });

  it("toggles pause when the playing track is clicked again", () => {
    const songs = [song("a")];
    usePlayer.setState({ queue: songs, index: 0, isPlaying: true });
    wrap(<TrackList songs={songs} />);
    fireEvent.click(screen.getByRole("button", { name: "Pause Song a" }));
    expect(usePlayer.getState().isPlaying).toBe(false);
  });

  it("plays a song when its row or title is tapped, but not when an artist link is", () => {
    const songs = [song("a"), song("b")];
    wrap(<TrackList songs={songs} />);
    fireEvent.click(screen.getByText("Song b"));
    expect(current(usePlayer.getState())?.id).toBe("b");
    expect(usePlayer.getState().isPlaying).toBe(true);
    fireEvent.click(screen.getByText("Song b"));
    expect(usePlayer.getState().isPlaying).toBe(true);
    const artist = screen.getAllByRole("link")[0];
    if (artist) fireEvent.click(artist);
    expect(current(usePlayer.getState())?.id).toBe("b");
  });
});
