// Server scripts see a read-only global map in KubeJS 2101.7.2. Create the
// mutable ownership holder at startup; its contents survive server /reload.
if (!global.lccLoadBots) global.lccLoadBots = { bots: [], next: 1 }
