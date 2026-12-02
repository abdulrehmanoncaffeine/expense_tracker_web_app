import * as RN from 'react-native-web';

export * from 'react-native-web';

export const Alert = {
  alert(title, message = '', buttons = [{ text: 'OK' }]) {
    const text = [title, message].filter(Boolean).join('\n\n');
    if (buttons.length <= 1) {
      window.alert(text);
      return;
    }
    const destructive = buttons.find((b) => b.style === 'destructive') || buttons[buttons.length - 1];
    if (window.confirm(text)) destructive?.onPress?.();
    else buttons.find((b) => b.style === 'cancel')?.onPress?.();
  },
};

export const Platform = RN.Platform;
