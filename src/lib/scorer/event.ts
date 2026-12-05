/**
 * Event helpers now come from the shared domain. `AnyEvent` is the domain's
 * stored event (a contract event or a well-formed future type this build keeps
 * in the log but does not fold).
 */
export {
  isKnownEvent,
  isKnownEventType,
  type StoredEvent as AnyEvent,
} from "@olb/contract/domain";
