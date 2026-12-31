import "./CornerLogo.css";

interface CornerLogoProps {
  onClick: () => void;
  ariaLabel: string;
  title?: string;
  /**
   * "light" (default): Azure Mist mark with subtle shadow (for dark/photo headers like Home).
   * "adaptive": flips automatically between Dusk Blue and Azure Mist when an ancestor has `.is-top-dark`.
   */
  tone?: "light" | "adaptive";
}

/**
 * Shared fixed top-right AP corner mark with identical 5-slice CRT horizontal
 * slit-slice glitch hover animation across every page.
 */
export function CornerLogo({
  onClick,
  ariaLabel,
  title,
  tone = "light",
}: CornerLogoProps) {
  return (
    <button
      type="button"
      className={`ap-corner-mark ${tone === "adaptive" ? "ap-corner-mark--adaptive" : ""}`}
      onClick={onClick}
      aria-label={ariaLabel}
      title={title}
    >
      <span className="ap-corner-base" aria-hidden="true" />
      <span className="ap-corner-ghost" aria-hidden="true" />
      <span className="ap-corner-slice ap-corner-slice--1" aria-hidden="true" />
      <span className="ap-corner-slice ap-corner-slice--2" aria-hidden="true" />
      <span className="ap-corner-slice ap-corner-slice--3" aria-hidden="true" />
      <span className="ap-corner-slice ap-corner-slice--4" aria-hidden="true" />
      <span className="ap-corner-slice ap-corner-slice--5" aria-hidden="true" />
    </button>
  );
}

export default CornerLogo;
