# Chef AI Mobile

Expo (React Native) app for the Chef AI food recommendation platform.

## Accessibility Testing

All interactive elements include `accessibilityLabel`, `accessibilityRole`, `accessibilityHint`, and `accessibilityState` props in Mongolian language.

### iOS — VoiceOver

1. **Settings → Accessibility → VoiceOver** — toggle on
2. Single tap to focus an element; double-tap to activate
3. Swipe left/right to move between elements
4. Test every screen: home, search, recipe detail, chat, meal plan, profile, settings

### Android — TalkBack

1. **Settings → Accessibility → TalkBack** — toggle on
2. Single tap to focus; double-tap to activate
3. Swipe left/right to move between elements
4. Use the TalkBack menu (swipe down-then-right) to change granularity

### Recommended ESLint plugin

If ESLint is configured in this project, add [`eslint-plugin-react-native-a11y`](https://github.com/FormidableLabs/eslint-plugin-react-native-a11y) to catch missing accessibility props at lint time:

```sh
npm install --save-dev eslint-plugin-react-native-a11y
```

Then in your ESLint config:

```json
{
  "plugins": ["react-native-a11y"],
  "extends": ["plugin:react-native-a11y/all"]
}
```
