// The Mother layout pieces the home, contact and resume pages share with the case studies
// (CaseMother.jsx keeps its own copies): a 12-column grid, a column helper, and a section that
// opens with a full-width hairline, its name in columns 1 to 3 and its content from column 4.
import { Footer } from "./NextApp";

export const Grid = ({ className = "", children }) => <div className={`m-grid ${className}`}>{children}</div>;
// a helper, not a component
// eslint-disable-next-line react-refresh/only-export-components
export const at = (col) => (col ? { "--c": col } : undefined);

export const Section = ({ title, aside, col = "4 / span 9", className = "", children }) => (
  <section className={`m-section ${className}`}>
    <Grid>
      <h2 className="m-h" style={at("1 / span 3")}>{title}</h2>
      <div className="min-w-0" style={at(col)}>{children}</div>
      {aside}
    </Grid>
  </section>
);

// the footer on the grid's gutter, under a hairline
export const PageFoot = () => <div className="m-foot m-foot-page"><Footer tight /></div>;
