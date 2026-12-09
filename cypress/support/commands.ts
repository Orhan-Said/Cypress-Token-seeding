import { seedToken, type SeedTokenOptions } from "./auth/seedToken";
import type { TestUser } from "./auth/config";

declare global {
  namespace Cypress {
    interface Chainable {
      /**
       * Log in over the API once, cache the session and seed the token.
       * @example cy.seedToken({ email, password }, { visit: "/account/settings" })
       * @example cy.seedToken() // account from CYPRESS_USER_EMAIL and CYPRESS_USER_PASSWORD
       */
      seedToken(user?: TestUser, options?: SeedTokenOptions): Chainable<void>;
    }
  }
}

Cypress.Commands.add("seedToken", seedToken);
