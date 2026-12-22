import React from "react";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { CentralProvider } from "./src/CentralContext";
import { CentralApp } from "./src/CentralApp";
import { LaunchFlow } from "./src/intro/LaunchFlow";
import { LanguageProvider } from "./src/i18n";
export default function App() {
  return (
    <SafeAreaProvider>
      <LanguageProvider>
        <CentralProvider>
          <LaunchFlow>
            <CentralApp />
          </LaunchFlow>
        </CentralProvider>
      </LanguageProvider>
    </SafeAreaProvider>
  );
}
