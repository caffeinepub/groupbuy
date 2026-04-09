import { createActor } from "../backend";

// Pass the raw createActor function to useActor — it calls createActorWithConfig internally
export { createActor as actorFactory };
