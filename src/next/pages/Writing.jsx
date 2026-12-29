// Writing, its own page (it used to sit on Home): the title at 60px, then the pieces as posters in deep
// frames: each cover printed grainy black and white on paper, the title set under it like a film
// poster's credits; pointing at one brings its colour back.
import { useRef } from "react";
import { usePageMotion } from "../shared";
import { Grid, at, PageFoot } from "../mother";
import { writing } from "../../revamp/data/content";

export default function Writing() {
  const root = useRef(null);
  usePageMotion(root);
  return (
    <main ref={root} className="case-mother mh mw">
      <Grid className="mw-head">
        <h1 data-fade className="m-xl" style={at("1 / span 8")}>Writing</h1>
        <p data-fade className="m-grey mw-sub" style={at("1 / span 6")}>Notes on interviewing in tech, and the address I gave at my commencement.</p>
      </Grid>
      <Grid className="mw-list">
        <ul className="mh-posters" style={at("1 / span 12")}>
          {writing.map((w, i) => (
            <li key={w.link} data-fade>
              <a href={w.link} target="_blank" rel="noopener noreferrer" className="mh-poster no-red">
                <span className="mh-poster-frame">
                  <span className="mh-poster-paper">
                    <span className="mh-poster-art"><img src={w.image} alt="" loading="lazy" /></span>
                    <span className="mh-poster-credits">
                      <span className="mh-poster-n">{String(i + 1).padStart(2, "0")}</span>
                      <span className="mh-poster-title">{w.title}</span>
                      <span className="mh-poster-meta">{w.where} · {w.when}</span>
                    </span>
                  </span>
                </span>
                <span className="mh-poster-read m-grey">{w.read}</span>
              </a>
            </li>
          ))}
        </ul>
      </Grid>
      <PageFoot />
    </main>
  );
}
