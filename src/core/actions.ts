/** Public entry point for recommended actions: re-exports the model and every action builder. */
export {
  ACTION_IDS,
  type Action,
  type ActionId,
  type Context,
  type Cost,
  type Group,
} from "./action-model";
export { fuelAction, hoodAction, purifierAction, windowsAction } from "./home-actions";
export { careActions, exerciseAction, maskAction } from "./routine-actions";
export { commuteAction, communityActions } from "./travel-actions";
