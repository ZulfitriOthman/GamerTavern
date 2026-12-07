import { router, type Href } from 'expo-router';

/**
 * Switches to a top-level module like a tab bar: the stack is reset to just that module, so
 * moving between modules never piles up hidden screens and Android back does not replay every
 * module visited. Detail screens (e.g. a transaction) are still pushed on top with router.push.
 */
export function goToModule(href: Href) {
  if (router.canDismiss()) router.dismissAll();
  router.replace(href);
}
