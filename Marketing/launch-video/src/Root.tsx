import { Composition } from "remotion";
import { LimitLaunch, DURATION } from "./LimitLaunch";
import { Cover } from "./Cover";
import { CarPlayMock } from "./CarPlayMock";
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
    <Composition id="CarPlayMock" component={CarPlayMock} durationInFrames={1} fps={FPS} width={1920} height={720} />
  </>
  );
};
