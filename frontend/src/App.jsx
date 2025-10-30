// src/App.jsx
import { useState } from "react";
import ForceGraphView from "./ForceGraphView";

function App() {
  const [artistInput, setArtistInput] = useState("");
  const [artists, setArtists] = useState([]); // array of strings
  const [graph, setGraph] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Fetch and merge for all current artists
  async function fetchAllGraphs(artistList) {
    if (!artistList.length) {
      setGraph(null);
      return;
    }
    setLoading(true);
    setError("");
    try {
      const responses = await Promise.all(artistList.map(async (artist) => {
        const res = await fetch(
          `http://localhost:8000/graph?artist=${encodeURIComponent(artist)}`
        );
        if (!res.ok) throw new Error(`Backend error for ${artist}`);
        return res.json();
      }));
      // Combine all graphs
      const merged = { nodes: [], edges: [] };
      const nodeSet = new Map();
      // Edge deduplication: unordered
      const edgePairMap = new Map();
      for (const g of responses) {
        for (const node of g.nodes) {
          if (!nodeSet.has(node.id)) nodeSet.set(node.id, node);
        }
        for (const edge of g.edges) {
          // Compute canonical key (unordered)
          const key = [edge.from, edge.to].sort().join('|');
          const dirKey = `${edge.from}|${edge.to}`; // directed (for arrow rendering)
          if (!edgePairMap.has(key)) {
            edgePairMap.set(key, { ...edge, from: edge.from, to: edge.to, mutual: false, present: { [dirKey]: true } });
          } else {
            // If both directions exist, mark as mutual
            const e = edgePairMap.get(key);
            if (!e.present[dirKey]) {
              e.mutual = true;
              e.present[dirKey] = true;
            }
          }
        }
      }
      merged.nodes = Array.from(nodeSet.values());
      merged.edges = Array.from(edgePairMap.values()).map(e => ({
        from: e.from,
        to: e.to,
        mutual: e.mutual,
      }));
      setGraph(merged);
    } catch (err) {
      setError(err.message || "Something went wrong");
      setGraph(null);
    } finally {
      setLoading(false);
    }
  }

  // Add artist
  const addArtist = () => {
    const name = artistInput.trim();
    if (!name || artists.includes(name)) return;
    const updated = [...artists, name];
    setArtists(updated);
    setArtistInput("");
    fetchAllGraphs(updated);
  };

  // Remove artist
  const removeArtist = (name) => {
    const updated = artists.filter((a) => a !== name);
    setArtists(updated);
    fetchAllGraphs(updated);
  };

  // Clear all
  const clearAll = () => {
    setArtists([]);
    setGraph(null);
    setArtistInput("");
    setError("");
  };

  // Add on enter key
  const onInputKeyDown = (e) => {
    if (e.key === "Enter") {
      addArtist();
    }
  };

  return (
    <div style={{ width: "100vw", height: "100vh", boxSizing: "border-box", overflow: "hidden", background: "none", display: "flex", flexDirection: "column", alignItems: "center" }}>
      <div style={{
        minWidth: 320,
        background: "rgba(30,36,51,0.81)",
        borderRadius: 24,
        boxShadow: "0 2px 16px #1121503c",
        margin: "2.2rem 0 1.2rem 0",
        padding: "1.2rem 2.5rem 1.3rem 2.5rem",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: "0.5rem",
        zIndex: 5
      }}>
        <h1 style={{margin:0}}>Modern Rock Graph</h1>
        <div style={{ display: "flex", gap: ".5rem", flexWrap: "wrap", alignItems: "center", marginBottom: artists.length ? 10 : 0 }}>
          {artists.map(name => (
            <span key={name} style={{
              display: "inline-flex", alignItems: "center",
              background: "#232f3c",
              color: "#fefeff",
              fontWeight: 500,
              borderRadius: 99,
              padding: "0.32em 0.85em 0.32em 0.85em",
              marginRight: 5,
              fontSize: ".99em"
            }}>
              {name}
              <button aria-label={`Remove ${name}`} onClick={() => removeArtist(name)} style={{
                marginLeft: 7, border: 0, background: "none", color: "#fca311", fontWeight: 700,
                cursor: "pointer", borderRadius: "50%", width: "1.4em", height: "1.4em", fontSize: "1.12em",
                display: "flex", alignItems: "center", justifyContent: "center",
                padding: 0, lineHeight: 1
              }}>&times;</button>
            </span>
          ))}
        </div>
        <div style={{ display: "flex", gap: "0.5em", width: "100%", alignItems: "center", marginTop: 2 }}>
          <input
            value={artistInput}
            onChange={e => setArtistInput(e.target.value)}
            onKeyDown={onInputKeyDown}
            placeholder="Add artist..."
            style={{ flex: 1 }}
            autoFocus
          />
          <button type="button" onClick={addArtist}>Add</button>
          <button type="button" onClick={clearAll} style={{ background: "#3e485a", color: "#fca311", marginLeft: 3 }}>Clear</button>
        </div>
      </div>
      {loading && <p style={{ color: "#94b6fd", fontWeight: 500, margin: 0 }}>Loading…</p>}
      {error && <p style={{ color: "#ef8787", marginTop: 0 }}>{error}</p>}
      <div style={{ flex: 1, width: "100%", minHeight: 0, minWidth: 0, overflow: "hidden" }}>
        <ForceGraphView data={graph} />
      </div>
    </div>
  );
}

export default App;
