// SPDX-License-Identifier: MIT
pragma solidity ^0.8.30;

import "forge-std/Script.sol";
import "../src/SavingsVault.sol";

/**
 * @notice Deploys SavingsVault to Arc Testnet.
 *
 * Usage:
 *   forge script script/Deploy.s.sol \
 *     --rpc-url $ARC_TESTNET_RPC_URL \
 *     --broadcast
 */
contract Deploy is Script {
    // Arc Testnet official token addresses (from docs.arc.network)
    address constant USDC = 0x3600000000000000000000000000000000000000;
    address constant EURC = 0x89B50855Aa3bE2F677cD6303Cec089B5F319D72a;

    function run() external {
        uint256 deployerPrivateKey = vm.envUint("PRIVATE_KEY");
        vm.startBroadcast(deployerPrivateKey);

        SavingsVault vault = new SavingsVault(USDC, EURC);

        vm.stopBroadcast();

        console.log("========================================");
        console.log("SavingsVault deployed to:", address(vault));
        console.log("USDC address:", USDC);
        console.log("EURC address:", EURC);
        console.log("========================================");
        console.log("Copy the vault address above and set:");
        console.log("NEXT_PUBLIC_VAULT_ADDRESS=<address> in .env.local");
    }
}

