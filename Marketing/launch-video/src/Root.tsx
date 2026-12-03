import { Composition } from "remotion";
import { LimitLaunch, DURATION } from "./LimitLaunch";
import { FPS, HEIGHT, WIDTH } from "./theme";

export const RemotionRoot: React.FC = () => {
  return (
    <Composition
      id="LimitLaunch"
      component={LimitLaunch}
      durationInFrames={DURATION}
      fps={FPS}
      width={WIDTH}
      height={HEIGHT}
    />
  );
};
