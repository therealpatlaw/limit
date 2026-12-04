import { Composition } from "remotion";
import { LimitLaunch, DURATION } from "./LimitLaunch";
import { Cover } from "./Cover";
import { FPS, HEIGHT, WIDTH } from "./theme";

export const RemotionRoot: React.FC = () => {
  return (
    <>
    <Composition
      id="LimitLaunch"
      component={LimitLaunch}
      durationInFrames={DURATION}
      fps={FPS}
      width={WIDTH}
      height={HEIGHT}
    />
    <Composition id="LimitCover" component={Cover} durationInFrames={1} fps={FPS} width={WIDTH} height={HEIGHT} defaultProps={{ variant: "red" }} />
    <Composition id="LimitCoverCream" component={Cover} durationInFrames={1} fps={FPS} width={WIDTH} height={HEIGHT} defaultProps={{ variant: "cream" }} />
  </>
  );
};
