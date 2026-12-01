import { Component } from '@angular/core';

@Component({
  selector: 'app-hourglass-background',
  standalone: true,
  template: `
    <div class="shared-hourglass-vectors" aria-hidden="true">
      <svg viewBox="0 0 100 100" preserveAspectRatio="none">
        <path id="sharedLoginLeftOuterPath" class="hourglass-line" d="M18 0 C17.4 12, 17.6 22, 20 30 C22.8 39, 28.6 47, 34 56 C39.2 64.4, 43.6 71.2, 45 79.6 C46.2 86.2, 46.4 92.6, 44 100" />
        <path id="sharedLoginLeftInnerPath" class="hourglass-line" d="M31.5 1 C32.4 10.8, 33.8 19.4, 36.2 27.6 C39 37, 43.2 44.8, 46.4 53.2 C49.4 61.4, 50.8 69.2, 50.2 76.4 C49.6 84.4, 49.4 92.2, 48 100" />
        <path id="sharedLoginRightMidPath" class="hourglass-line" d="M83 3 C84 12.8, 84 21.8, 82.4 30.4 C80.4 40.2, 75.6 47.4, 69.2 53.4 C62.2 60, 54.6 64, 49.8 69.6 C47.2 73.4, 46.4 80.4, 46.8 89.4 C47 93.2, 47.4 96.4, 50 100" />
        <path id="sharedLoginRightInnerPath" class="hourglass-line" d="M76.5 2 C77.4 10.8, 77.4 19.2, 75.8 27.2 C74 36, 70.6 43.4, 65.8 50.8 C61 58.2, 56 64.8, 53.8 72.4 C52.8 78.8, 52.2 88.2, 50.8 100" />
        <path id="sharedLoginRightOuterPath" class="hourglass-line" d="M116 12 C108.6 22.4, 101.8 32.2, 95.6 41.6 C88.8 51.8, 83.6 60.6, 80.2 70.2 C77.4 78.8, 76.6 88.2, 76.8 97.2 C76.8 98.4, 76.9 99.3, 77 100" />

        <line class="login-pulse-line login-pulse-line-glow" x1="-4.5" y1="0" x2="4.5" y2="0">
          <animateMotion id="sharedLoginRightInnerMotionGlow" begin="0s;sharedLoginCycleRestart.end+2s" dur="0.72s" rotate="auto">
            <mpath href="#sharedLoginRightInnerPath" />
          </animateMotion>
          <animate attributeName="opacity" begin="0s;sharedLoginCycleRestart.end+2s" dur="0.72s" values="0;0.62;0.62;0" keyTimes="0;0.06;0.92;1" fill="freeze" />
        </line>
        <line class="login-pulse-line" x1="-4.5" y1="0" x2="4.5" y2="0">
          <animateMotion id="sharedLoginRightInnerMotion" begin="0s;sharedLoginCycleRestart.end+2s" dur="0.72s" rotate="auto">
            <mpath href="#sharedLoginRightInnerPath" />
          </animateMotion>
          <animate attributeName="opacity" begin="0s;sharedLoginCycleRestart.end+2s" dur="0.72s" values="0;1;1;0" keyTimes="0;0.06;0.92;1" fill="freeze" />
        </line>
        <line class="login-pulse-line login-pulse-line-glow" x1="-4.5" y1="0" x2="4.5" y2="0">
          <animateMotion id="sharedLoginRightOuterMotionGlow" begin="0s;sharedLoginCycleRestart.end+2s" dur="0.72s" rotate="auto">
            <mpath href="#sharedLoginRightOuterPath" />
          </animateMotion>
          <animate attributeName="opacity" begin="0s;sharedLoginCycleRestart.end+2s" dur="0.72s" values="0;0.62;0.62;0" keyTimes="0;0.06;0.92;1" fill="freeze" />
        </line>
        <line class="login-pulse-line" x1="-4.5" y1="0" x2="4.5" y2="0">
          <animateMotion id="sharedLoginRightOuterMotion" begin="0s;sharedLoginCycleRestart.end+2s" dur="0.72s" rotate="auto">
            <mpath href="#sharedLoginRightOuterPath" />
          </animateMotion>
          <animate attributeName="opacity" begin="0s;sharedLoginCycleRestart.end+2s" dur="0.72s" values="0;1;1;0" keyTimes="0;0.06;0.92;1" fill="freeze" />
        </line>
        <line class="login-pulse-line login-pulse-line-glow" x1="-4.5" y1="0" x2="4.5" y2="0">
          <animateMotion id="sharedLoginRightMidMotionGlow" begin="0s;sharedLoginCycleRestart.end+2s" dur="0.72s" rotate="auto">
            <mpath href="#sharedLoginRightMidPath" />
          </animateMotion>
          <animate attributeName="opacity" begin="0s;sharedLoginCycleRestart.end+2s" dur="0.72s" values="0;0.62;0.62;0" keyTimes="0;0.06;0.92;1" fill="freeze" />
        </line>
        <line class="login-pulse-line" x1="-4.5" y1="0" x2="4.5" y2="0">
          <animateMotion id="sharedLoginRightMidMotion" begin="0s;sharedLoginCycleRestart.end+2s" dur="0.72s" rotate="auto">
            <mpath href="#sharedLoginRightMidPath" />
          </animateMotion>
          <animate attributeName="opacity" begin="0s;sharedLoginCycleRestart.end+2s" dur="0.72s" values="0;1;1;0" keyTimes="0;0.06;0.92;1" fill="freeze" />
        </line>
        <line class="login-pulse-line login-pulse-line-glow" x1="-4.5" y1="0" x2="4.5" y2="0">
          <animateMotion id="sharedLoginLeftOuterMotionGlow" begin="sharedLoginRightInnerMotion.end" dur="0.72s" rotate="auto" keyPoints="1;0" keyTimes="0;1" calcMode="linear">
            <mpath href="#sharedLoginLeftOuterPath" />
          </animateMotion>
          <animate attributeName="opacity" begin="sharedLoginRightInnerMotion.end" dur="0.72s" values="0;0.62;0.62;0" keyTimes="0;0.06;0.92;1" fill="freeze" />
        </line>
        <line class="login-pulse-line" x1="-4.5" y1="0" x2="4.5" y2="0">
          <animateMotion id="sharedLoginLeftOuterMotion" begin="sharedLoginRightInnerMotion.end" dur="0.72s" rotate="auto" keyPoints="1;0" keyTimes="0;1" calcMode="linear">
            <mpath href="#sharedLoginLeftOuterPath" />
          </animateMotion>
          <animate attributeName="opacity" begin="sharedLoginRightInnerMotion.end" dur="0.72s" values="0;1;1;0" keyTimes="0;0.06;0.92;1" fill="freeze" />
        </line>
        <line class="login-pulse-line login-pulse-line-glow" x1="-4.5" y1="0" x2="4.5" y2="0">
          <animateMotion id="sharedLoginLeftInnerMotionGlow" begin="sharedLoginRightInnerMotion.end" dur="0.72s" rotate="auto" keyPoints="1;0" keyTimes="0;1" calcMode="linear">
            <mpath href="#sharedLoginLeftInnerPath" />
          </animateMotion>
          <animate attributeName="opacity" begin="sharedLoginRightInnerMotion.end" dur="0.72s" values="0;0.62;0.62;0" keyTimes="0;0.06;0.92;1" fill="freeze" />
        </line>
        <line class="login-pulse-line" x1="-4.5" y1="0" x2="4.5" y2="0">
          <animateMotion id="sharedLoginCycleRestart" begin="sharedLoginRightInnerMotion.end" dur="0.72s" rotate="auto" keyPoints="1;0" keyTimes="0;1" calcMode="linear">
            <mpath href="#sharedLoginLeftInnerPath" />
          </animateMotion>
          <animate attributeName="opacity" begin="sharedLoginRightInnerMotion.end" dur="0.72s" values="0;1;1;0" keyTimes="0;0.06;0.92;1" fill="freeze" />
        </line>
      </svg>
    </div>
  `,
  styles: [`
    :host {
      position: fixed;
      inset: 0;
      pointer-events: none;
      z-index: 0;
      display: block;
    }

    .shared-hourglass-vectors {
      position: absolute;
      top: 0;
      right: 6vw;
      width: 34vw;
      min-width: 320px;
      height: 100%;
      opacity: 0.82;
    }

    :host-context(.login-page) .shared-hourglass-vectors {
      right: 12vw;
    }

    :host-context(.content-area) .shared-hourglass-vectors {
      right: -1vw;
      width: 38vw;
      min-width: 360px;
    }

    .shared-hourglass-vectors svg {
      display: block;
      width: 100%;
      height: 100%;
    }

    .hourglass-line {
      fill: none;
      stroke: rgba(168, 176, 184, 0.5);
      stroke-width: 0.46;
      stroke-linecap: round;
      vector-effect: non-scaling-stroke;
    }

    .login-pulse-line {
      stroke: #2B9EE5;
      stroke-width: 0.32;
      stroke-linecap: round;
      opacity: 0;
      filter: drop-shadow(0 0 6px rgba(43, 158, 229, 0.55));
      transform-box: fill-box;
    }

    .login-pulse-line-glow {
      stroke: rgba(43, 158, 229, 0.32);
      stroke-width: 0.62;
      stroke-linecap: round;
      opacity: 0;
      filter: drop-shadow(0 0 8px rgba(43, 158, 229, 0.32));
    }
  `]
})
export class HourglassBackgroundComponent {}
