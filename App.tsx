import React from "react";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { CentralProvider } from "./src/CentralContext";
import { CentralApp } from "./src/CentralApp";
import { LaunchFlow } from "./src/intro/LaunchFlow";
export default function App() {
  return (
    <SafeAreaProvider>
      <CentralProvider>
        <LaunchFlow>
          <CentralApp />
        </LaunchFlow>
      </CentralProvider>
    </SafeAreaProvider>
  );
}
