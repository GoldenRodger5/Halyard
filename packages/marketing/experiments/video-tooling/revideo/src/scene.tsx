/** Tool test 2 (Revideo): the same "make it fit" beat as the Remotion test, 886×1920, 4 s. */
import { makeScene2D, Rect, Txt, Video, Circle } from '@revideo/2d';
import { all, createRef, easeInOutCubic, easeOutExpo, waitFor } from '@revideo/core';

export default makeScene2D('fit', function* (view) {
  view.fill('#F7F4ED');
  const screen = createRef<Rect>();
  const video = createRef<Video>();
  const ring = createRef<Circle>();
  const cap = createRef<Txt>();
  const s = 724 / 1320;
  view.add(
    <>
      <Txt ref={cap} text="Gluten-free, for six." fontFamily="Instrument Serif" fontSize={60} fill="#1F1A17" x={-362 + 300} y={-960 + 150} opacity={0} />
      <Rect ref={screen} width={1320 * s} height={2868 * s} y={120} radius={187 * s} clip shadowColor="rgba(70,40,20,0.22)" shadowBlur={60}>
        <Video ref={video} src="/segment.mp4" width={1320 * s} height={2868 * s} />
        <Circle ref={ring} width={430 * s} height={148 * s} x={(485 - 660) * s} y={(997 - 1434) * s} stroke="#A3492A" lineWidth={6} end={0} />
      </Rect>
    </>,
  );
  video().play();
  yield* all(cap().opacity(1, 0.6, easeOutExpo), cap().y(-960 + 140, 0.6, easeOutExpo));
  yield* waitFor(0.3);
  yield* all(ring().end(1, 0.6, easeInOutCubic), screen().scale(1.1, 0.8, easeInOutCubic));
  yield* waitFor(2.3);
});
