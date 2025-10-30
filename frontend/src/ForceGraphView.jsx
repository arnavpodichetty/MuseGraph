import ForceGraph2D from "react-force-graph-2d";
import { useRef, useState } from "react";

export default function ForceGraphView({ data }) {
  let graphData;
  if (!data) {
    graphData = {
      nodes: [
        { id: "Demo A" },
        { id: "Demo B" },
        { id: "Demo C" },
      ],
      links: [
        { source: "Demo A", target: "Demo B" },
        { source: "Demo A", target: "Demo C" },
      ],
    };
  } else {
    graphData = {
      nodes: data.nodes.map((n) => ({
        id: n.id,
        name: n.name,
        source: n.source,
      })),
      links: data.edges.map((e) => ({
        source: e.from,
        target: e.to,
        mutual: e.mutual,
      })),
    };
  }

  // Custom node and link rendering to match app color scheme
  function paintNode(node, ctx, globalScale) {
    const label = node.name || node.id;
    const fontSize = 14 / globalScale;
    ctx.font = `600 ${fontSize}px Inter,sans-serif`;
    const textWidth = ctx.measureText(label).width;
    const radius = 5;
    ctx.beginPath();
    ctx.arc(node.x, node.y, radius, 0, 2 * Math.PI, false);
    ctx.fillStyle = node.source ? "#6da9fa" : "#a5b9e2";
    ctx.globalAlpha = 1;
    ctx.shadowColor = "#477bed2a";
    ctx.shadowBlur = 16;
    ctx.fill();
    ctx.globalAlpha = 1.0;
    ctx.shadowBlur = 0;
    ctx.strokeStyle = "#fff4";
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#eef8ff";
    ctx.globalAlpha = 1.0;
    ctx.fillText(label, node.x, node.y);
  }

  function paintLink(link, ctx) {
    ctx.save();
    ctx.strokeStyle = "#83b0ea";
    ctx.globalAlpha = 1;
    ctx.lineWidth = link.mutual ? 2.4 : 3;
    ctx.beginPath();
    ctx.moveTo(link.source.x, link.source.y);
    ctx.lineTo(link.target.x, link.target.y);
    ctx.stroke();
    ctx.restore();
  }

  return (
    <div style={{ width: "100%", height: "100%" }}>
      <ForceGraph2D
        style={{ width: "100%", height: "100%" }}
        graphData={graphData}
        nodeLabel={(node) => node.name || node.id}
        nodeAutoColorBy={undefined}
        nodeCanvasObject={paintNode}
        linkCanvasObject={paintLink}
        enableNodeDrag={true}
      />
    </div>
  );
}
