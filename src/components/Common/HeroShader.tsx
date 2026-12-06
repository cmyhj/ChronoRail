import { MeshGradient } from "@paper-design/shaders-react";
import type { Theme } from '../../hooks/useTheme';

export function ShaderBackground({ theme }: { theme: Theme }) {
  if (theme === 'light') {
    return (
      <div
        aria-hidden="true"
        className="fixed inset-0 pointer-events-none z-0"
        style={{ background: 'radial-gradient(circle at 15% 0%, rgba(99, 102, 241, 0.08), transparent 34%), radial-gradient(circle at 90% 8%, rgba(14, 165, 233, 0.06), transparent 28%)' }}
      />
    );
  }

  if (theme === 'gaming') {
    return (
      <div
        aria-hidden="true"
        className="shader-background fixed inset-0 pointer-events-none z-0"
        style={{ background: 'radial-gradient(ellipse at 12% 0%, rgba(124, 58, 237, 0.32), transparent 48%), radial-gradient(ellipse at 88% 0%, rgba(219, 39, 119, 0.22), transparent 42%)' }}
      />
    );
  }

  return (
    <div aria-hidden="true" className="shader-background fixed inset-0 w-full h-full overflow-hidden pointer-events-none z-0">
      <MeshGradient
        className="absolute inset-0 w-full h-full"
        colors={["#0d1428", "#16224e", "#232a6e", "#3a2578", "#552070", "#6e1f58", "#7a2430", "#1a3a3a"]}
        speed={0.5}
        distortion={0.6}
        swirl={0.25}
        grainOverlay={0.06}
      />
    </div>
  );
}
