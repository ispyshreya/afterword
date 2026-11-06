import { useEffect, useRef } from "react";
import { paintBeach } from "./Wallpaper";
export function portrait(
  ctx: CanvasRenderingContext2D,
  name: string,
  x: number,
  y: number,
  scale = 1,
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  const tess = /Tess|Callie|AGEPROG|1980/.test(name),
    marcus = /Marcus|Dunleavy|BANGOR|AVATAR/.test(name),
    wren = /Wren|hi/.test(name);
  const seed = hash(name);
  const skin = tess
      ? "#d8a98c"
      : marcus
        ? "#d9b5a2"
        : wren
          ? "#bd8c77"
          : ["#bd8c77", "#925f4f", "#e2b49b", "#a47c65"][seed % 4],
    hair = tess
      ? "#684536"
      : marcus
        ? name.includes("Dunleavy")
          ? "#4e4144"
          : "#79747f"
        : wren
          ? "#744636"
          : ["#49415b", "#6e4a38", "#c29666", "#312c36", "#88727c"][seed % 5];
  ctx.fillStyle = tess ? "#9696b3" : marcus ? "#90bca7" : "#bb7d91";
  ctx.fillRect(5, 31, 30, 17);
  ctx.fillStyle = hair;
  ctx.fillRect(9, 5, 23, 30);
  ctx.fillStyle = skin;
  ctx.fillRect(11, 11, 19, 23);
  ctx.fillRect(8, 18, 25, 10);
  ctx.fillRect(17, 31, 8, 5);
  ctx.fillStyle = hair;
  ctx.fillRect(9, 5, 23, 9);
  if (marcus) {
    ctx.fillStyle = skin;
    ctx.fillRect(13, 6, 16, 9);
  }
  ctx.fillStyle = "#3b2e4a";
  ctx.fillRect(14, 20, 3, 3);
  ctx.fillRect(25, 20, 3, 3);
  ctx.fillRect(14, 17, 5, 1);
  ctx.fillRect(24, 17, 5, 1);
  ctx.fillStyle = name === "MarcusAfter" ? "#3b2e4a" : "#fff6ec";
  ctx.fillRect(15, 20, 1, 1);
  ctx.fillRect(26, 20, 1, 1);
  ctx.fillStyle = "#9c625d";
  ctx.fillRect(19, 28, 6, 1);
  if (marcus) {
    ctx.fillStyle = "#b0a5ae";
    ctx.fillRect(16, 26, 12, 2);
  }
  if (tess) {
    ctx.fillStyle = "#e8a0a8";
    ctx.fillRect(14, 16, 1, 3);
    ctx.fillRect(15, 17, 1, 3);
  }
  if (!tess && !marcus && seed % 3 === 0) {
    ctx.strokeStyle = "#3b2e4a";
    ctx.lineWidth = 1;
    ctx.strokeRect(12, 19, 7, 5);
    ctx.strokeRect(23, 19, 7, 5);
    ctx.fillStyle = "#3b2e4a";
    ctx.fillRect(19, 21, 4, 1);
  }
  ctx.restore();
}
function hash(seed: string) {
  let h = 2166136261;
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return h >>> 0;
}
export function Portrait({ name, size = 48 }: { name: string; size?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ctx = ref.current!.getContext("2d")!;
    ctx.clearRect(0, 0, 48, 48);
    portrait(ctx, name, 4, 0);
  }, [name]);
  return (
    <canvas
      ref={ref}
      width={48}
      height={48}
      style={{ width: size, height: size, imageRendering: "pixelated" }}
      aria-label={name}
    />
  );
}
export function paintScene(
  ctx: CanvasRenderingContext2D,
  scene: string,
  seed: string,
) {
  const n = hash(seed);
  ctx.fillStyle = ["#e4c9d6", "#c5d7d3", "#d6cbe7", "#e7d5bd"][n % 4];
  ctx.fillRect(0, 0, 160, 120);
  ctx.fillStyle = "#faf0d6";
  ctx.fillRect(14, 10, 43, 49);
  ctx.fillStyle = "#abbeca";
  ctx.fillRect(17, 13, 37, 42);
  ctx.fillStyle = "#e8d6b8";
  ctx.fillRect(0, 88, 160, 32);
  ctx.fillStyle = "#bfa0a0";
  ctx.fillRect(0, 86, 160, 3);
  if (["beach", "jetty", "sunset"].includes(scene)) {
    ctx.save();
    ctx.scale(0.5, 0.667);
    paintBeach(ctx, scene === "jetty" ? 4 : 0, n % 50);
    ctx.restore();
    if (scene === "jetty") {
      ctx.fillStyle = "#433849";
      ctx.fillRect(60, 77, 85, 4);
      for (let i = 0; i < 6; i++) {
        ctx.fillRect(65 + i * 14, 80, 3, 28);
        ctx.fillStyle = "#ffe7a3";
        ctx.fillRect(70 + i * 13, 60 + (i % 2) * 3, 3, 5);
        ctx.fillStyle = "#433849";
      }
    }
  } else if (scene === "cat") {
    ctx.fillStyle = "#9d92a1";
    ctx.fillRect(60, 65, 40, 21);
    ctx.fillRect(53, 45, 31, 27);
    ctx.beginPath();
    ctx.moveTo(53, 48);
    ctx.lineTo(56, 33);
    ctx.lineTo(65, 46);
    ctx.moveTo(73, 45);
    ctx.lineTo(82, 34);
    ctx.lineTo(84, 51);
    ctx.fill();
    ctx.fillRect(96, 57, 7, 25);
    ctx.fillRect(100, 55, 13, 6);
    ctx.fillStyle = "#fff6ec";
    ctx.fillRect(64, 65, 10, 16);
    ctx.fillStyle = "#3b2e4a";
    ctx.fillRect(58, 55, 3, 3);
    ctx.fillRect(74, 55, 3, 3);
    ctx.fillStyle = "#ecb1be";
    ctx.fillRect(66, 61, 3, 2);
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = "#787281";
      ctx.fillRect(58 + i * 9, 48, 3, 5);
    }
  } else if (scene === "mic") {
    ctx.fillStyle = "#4d425d";
    ctx.fillRect(40, 100, 80, 4);
    ctx.fillRect(78, 64, 3, 36);
    ctx.fillStyle = "#716376";
    ctx.fillRect(68, 31, 23, 39);
    ctx.fillStyle = "#3b2e4a";
    for (let y = 35; y < 64; y += 4) ctx.fillRect(71, y, 17, 1);
    ctx.fillStyle = "#a1bfae";
    ctx.fillRect(111, 61, 30, 23);
    ctx.fillStyle = "#3b2e4a";
    ctx.fillRect(114, 64, 24, 16);
    ctx.fillStyle = "#e8c1b5";
    ctx.fillRect(23, 74, 21, 17);
  } else if (scene === "chip") {
    ctx.fillStyle = "#3b2e4a";
    ctx.beginPath();
    ctx.arc(80, 72, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#dbbc77";
    ctx.beginPath();
    ctx.arc(80, 72, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#f9e6a4";
    ctx.beginPath();
    ctx.arc(80, 72, 17, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#8d6951";
    ctx.font = "8px monospace";
    ctx.fillText("2 YEARS", 64, 74);
    ctx.fillRect(70, 61, 20, 1);
    ctx.fillRect(70, 80, 20, 1);
  } else if (scene === "portrait" || scene === "group") {
    portrait(ctx, seed, 60, 35, 1.5);
    if (scene === "group") {
      portrait(ctx, "Wren", 16, 45, 1.2);
      portrait(ctx, "Tess", 112, 45, 1.2);
    }
  } else if (scene === "rain") {
    ctx.fillStyle = "#8b819a";
    ctx.fillRect(0, 65, 160, 55);
    ctx.fillStyle = "#3d3954";
    for (let i = 0; i < 5; i++) {
      ctx.fillRect(i * 36, 20 + (i % 2) * 9, 30, 70);
      ctx.fillStyle = "#efceaa";
      for (let j = 0; j < 3; j++) ctx.fillRect(i * 36 + 6, 30 + j * 14, 5, 7);
      ctx.fillStyle = "#3d3954";
    }
    ctx.fillStyle = "#b9ddf5";
    for (let i = 0; i < 35; i++)
      ctx.fillRect((i * 17) % 160, (i * 23) % 120, 1, 5);
  } else if (scene === "doodle") {
    ctx.fillStyle = "#fff6ec";
    ctx.fillRect(20, 9, 120, 104);
    ctx.fillStyle = "#cdb8f0";
    for (let i = 0; i < 12; i++) ctx.fillRect(24, 15 + i * 8, 112, 1);
    ctx.strokeStyle = "#6b4e7a";
    ctx.lineWidth = 2;
    ctx.strokeRect(72, 54, 17, 23);
    ctx.beginPath();
    ctx.arc(80, 52, 7, Math.PI, 0);
    ctx.stroke();
    ctx.fillStyle = "#ffe7a3";
    ctx.fillRect(76, 60, 9, 12);
  } else {
    ctx.fillStyle = "#fdf1e8";
    ctx.beginPath();
    ctx.ellipse(82, 88, 34, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    if (scene === "food") {
      ctx.fillStyle = "#b58b55";
      for (let i = 0; i < 18; i++)
        ctx.fillRect(61 + ((i * 17) % 40), 77 + ((i * 7) % 14), 5, 4);
      ctx.fillStyle = "#7b9b73";
      ctx.fillRect(66, 84, 12, 3);
    } else {
      ctx.fillStyle = "#eee7ef";
      ctx.fillRect(66, 60, 28, 27);
      ctx.fillRect(94, 65, 10, 15);
      ctx.fillStyle = "#715656";
      ctx.fillRect(69, 58, 22, 5);
      ctx.fillStyle = "#fff6ec";
      ctx.fillRect(98, 69, 4, 7);
      ctx.fillStyle = "#fff6ec88";
      ctx.fillRect(76, 42, 2, 9);
      ctx.fillRect(85, 37, 2, 12);
    }
  }
}
export default function Scene({
  scene = "coffee",
  seed = "Wren",
  width = 320,
}: {
  scene?: string;
  seed?: string;
  width?: number;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    paintScene(ref.current!.getContext("2d")!, scene, seed);
  }, [scene, seed]);
  return (
    <canvas
      className="scene"
      ref={ref}
      width={160}
      height={120}
      style={{ width, maxWidth: "100%", imageRendering: "pixelated" }}
    />
  );
}
