# Updating the app for new codes

A missing translation doesn't break the build: the user just sees a generic text. Always add both `es` and `en`.

| New code | Where |
|---|---|
| Error (`UPPERCASE`) | `errors` in `app/src/lib/i18n/common.es.json` and `common.en.json`; the `detail` fields are the text's parameters. Only letters and `_`, because `translateError` doesn't recognize digits |
| `event_code` | The `contract_events_event_code_check` constraint (recreate it with **all** codes), `EVENT_KEYS` in `app/src/features/contracts/hooks/useEventText.ts`, and the `contracts` i18n files |
| Notification code | `app/src/features/notifications/hooks/useNotificationText.ts`, its i18n files, and `navigation.ts` if it opens a different screen |
| Visible enum value | Search `app/src` for an existing value of the same enum and complete every list and translation |

A new `event_code` also goes through `notify_contract_event`: decide whether it notifies anyone.
