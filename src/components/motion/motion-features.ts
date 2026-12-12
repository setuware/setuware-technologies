/**
 * The animation features that `m` components need (animate, exit, variants,
 * hover, tap and in-view). Kept in its own module so `MotionProvider` can load
 * it after the page is interactive instead of shipping it in every first load.
 */
export { domAnimation as default } from "framer-motion";
