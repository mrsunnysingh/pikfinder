import { proxy } from '../../edge.js';
export const onRequest = ({ request }) => proxy(request);
