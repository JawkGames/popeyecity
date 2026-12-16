import { tone } from "./audio";
import { save } from "./combat";
export function story(end: boolean, done: () => void) {
  const frame = document.createElement("div");
  frame.className = "film";
  const skip = document.createElement("button");
  skip.id = "skip";
  skip.textContent = save.lang === "tr" ? "Atla  ›" : "Skip  ›";
  const picture = document.createElement("div");
  frame.append(picture, skip);
  document.querySelector("main")!.append(frame);
  let n = end ? 8 : 0;
  function finish() {
    clearInterval(timer);
    frame.remove();
    done();
  }
  function next() {
    if (n === (end ? 16 : 8)) {
      finish();
      return;
    }
    picture.style.backgroundPosition =
      ((n % 4) * 100) / 3 + "% " + (Math.floor(n / 4) * 100) / 3 + "%";
    picture.animate(
      [
        { transform: "scale(1.02)", opacity: 0.4 },
        { transform: "scale(1.08)", opacity: 1, offset: 0.3 },
        { transform: "scale(1.16)" },
      ],
      { duration: 1600, fill: "forwards" },
    );
    tone(
      [330, 440, 523, 392, 440, 392, 294, 330][n % 8] * (end ? 1.25 : 1),
      1.6,
      0.09,
    );
    n++;
  }
  const timer = setInterval(next, 1600);
  next();
  skip.onclick = finish;
}
