// Mocks for React Native modules to allow compilation in Web environment

declare module 'react-native' {
    import * as React from 'react';

    export class View extends React.Component<any> { }
    export class Text extends React.Component<any> { }
    export const StyleSheet: { create: (obj: any) => any };
    export class Switch extends React.Component<any> { }
    export class TouchableOpacity extends React.Component<any> { }
    export class ScrollView extends React.Component<any> { }
    export const NativeModules: any;
    export class NativeEventEmitter {
        constructor(module?: any);
        addListener(event: string, callback: (event: any) => void): { remove: () => void };
        removeAllListeners(event: string): void;
    }
    export const Alert: { alert: (title: string, msg?: string, buttons?: any[]) => void };
    export class TextInput extends React.Component<any> { }
    export const Dimensions: { get: (dim: string) => { width: number, height: number } };
    export class StatusBar extends React.Component<any> { }
    export const Platform: { OS: string; select: (obj: any) => any };
    export interface ViewStyle { }
    export interface TextStyle { }
    export interface ImageStyle { }
}

declare module '@react-native-async-storage/async-storage' {
    const AsyncStorage: {
        getItem: (key: string) => Promise<string | null>;
        setItem: (key: string, value: string) => Promise<void>;
        removeItem: (key: string) => Promise<void>;
        clear: () => Promise<void>;
        getAllKeys: () => Promise<readonly string[]>;
    };
    export default AsyncStorage;
}

declare module '@react-native-community/slider' {
    import * as React from 'react';
    export default class Slider extends React.Component<any> { }
}
