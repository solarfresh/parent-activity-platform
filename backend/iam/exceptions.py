class AccountMergeConflict(Exception):
    """Verified email and phone point at different Users."""


class AccountDeactivated(Exception):
    """The resolved User is deactivated; login must be refused."""


class ProviderExchangeError(Exception):
    """Third-party authorization code exchange failed."""
