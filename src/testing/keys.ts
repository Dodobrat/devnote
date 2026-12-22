import { isApple } from "~/lib/utils";

// The key the app's shortcuts are held with on the machine that runs the tests.
export const MODIFIER_KEY = isApple ? "Meta" : "Control";
