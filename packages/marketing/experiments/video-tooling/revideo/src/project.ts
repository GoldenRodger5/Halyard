import { makeProject } from '@revideo/core';
import scene from './scene';
export default makeProject({ scenes: [scene], settings: { shared: { size: { x: 886, y: 1920 } }, rendering: { fps: 30 } } });
