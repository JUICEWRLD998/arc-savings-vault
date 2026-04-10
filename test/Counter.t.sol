// SPDX-License-Identifier: MIT
pragma solidity ^0.8.30;

import {Test} from "forge-std/Test.sol";
import "../src/SavingsVault.sol";
import "./mocks/MockERC20.sol";

contract SavingsVaultTest is Test {
    SavingsVault vault;
    MockERC20 usdc;
    MockERC20 eurc;
    MockERC20 unsupported;

    address alice = makeAddr("alice");
    address bob = makeAddr("bob");

    function setUp() public {
        usdc = new MockERC20("USD Coin", "USDC", 6);
        eurc = new MockERC20("Euro Coin", "EURC", 6);
        unsupported = new MockERC20("OtherToken", "OTHER", 6);
        vault = new SavingsVault(address(usdc), address(eurc));

        // Fund alice with 1 000 of each stablecoin
        usdc.mint(alice, 1_000e6);
        eurc.mint(alice, 1_000e6);

        // Alice grants unlimited allowance once
        vm.startPrank(alice);
        usdc.approve(address(vault), type(uint256).max);
        eurc.approve(address(vault), type(uint256).max);
        vm.stopPrank();
    }

    // ─── Deposit ───────────────────────────────────────────────────────────────

    function testDepositUSDC() public {
        vm.prank(alice);
        vault.deposit(address(usdc), 100e6);
        assertEq(vault.balances(alice, address(usdc)), 100e6);
    }

    function testDepositEURC() public {
        vm.prank(alice);
        vault.deposit(address(eurc), 100e6);
        assertEq(vault.balances(alice, address(eurc)), 100e6);
    }

    function testDepositUpdatesVaultTokenBalance() public {
        vm.prank(alice);
        vault.deposit(address(usdc), 250e6);
        assertEq(usdc.balanceOf(address(vault)), 250e6);
        assertEq(usdc.balanceOf(alice), 750e6);
    }

    function testDepositZeroReverts() public {
        vm.prank(alice);
        vm.expectRevert(SavingsVault.ZeroAmount.selector);
        vault.deposit(address(usdc), 0);
    }

    function testDepositUnsupportedTokenReverts() public {
        unsupported.mint(alice, 100e6);
        vm.startPrank(alice);
        unsupported.approve(address(vault), type(uint256).max);
        vm.expectRevert(abi.encodeWithSelector(SavingsVault.UnsupportedToken.selector, address(unsupported)));
        vault.deposit(address(unsupported), 100e6);
        vm.stopPrank();
    }

    function testDepositEventEmitted() public {
        vm.prank(alice);
        vm.expectEmit(true, true, false, true);
        emit SavingsVault.Deposited(alice, address(usdc), 100e6);
        vault.deposit(address(usdc), 100e6);
    }

    // ─── Withdraw ──────────────────────────────────────────────────────────────

    function testWithdrawPartial() public {
        vm.startPrank(alice);
        vault.deposit(address(usdc), 100e6);
        vault.withdraw(address(usdc), 40e6);
        vm.stopPrank();
        assertEq(vault.balances(alice, address(usdc)), 60e6);
    }

    function testWithdrawFull() public {
        vm.startPrank(alice);
        vault.deposit(address(usdc), 100e6);
        vault.withdraw(address(usdc), 100e6);
        vm.stopPrank();
        assertEq(vault.balances(alice, address(usdc)), 0);
    }

    function testWithdrawReturnsTokensToUser() public {
        vm.startPrank(alice);
        vault.deposit(address(usdc), 300e6);
        vault.withdraw(address(usdc), 120e6);
        vm.stopPrank();
        assertEq(usdc.balanceOf(alice), 820e6);
    }

    function testWithdrawExceedsBalanceReverts() public {
        vm.prank(alice);
        vault.deposit(address(usdc), 100e6);
        vm.prank(alice);
        vm.expectRevert(
            abi.encodeWithSelector(SavingsVault.InsufficientBalance.selector, 200e6, 100e6)
        );
        vault.withdraw(address(usdc), 200e6);
    }

    function testWithdrawZeroReverts() public {
        vm.prank(alice);
        vm.expectRevert(SavingsVault.ZeroAmount.selector);
        vault.withdraw(address(usdc), 0);
    }

    function testWithdrawEventEmitted() public {
        vm.startPrank(alice);
        vault.deposit(address(usdc), 100e6);
        vm.expectEmit(true, true, false, true);
        emit SavingsVault.Withdrawn(alice, address(usdc), 100e6);
        vault.withdraw(address(usdc), 100e6);
        vm.stopPrank();
    }

    // ─── Savings Goal ──────────────────────────────────────────────────────────

    function testSetGoal() public {
        vm.prank(alice);
        vault.setGoal(address(usdc), 500e6);
        assertEq(vault.goals(alice, address(usdc)), 500e6);
    }

    function testGoalSetEventEmitted() public {
        vm.prank(alice);
        vm.expectEmit(true, true, false, true);
        emit SavingsVault.GoalSet(alice, address(usdc), 500e6);
        vault.setGoal(address(usdc), 500e6);
    }

    function testSetGoalUnsupportedTokenReverts() public {
        vm.prank(alice);
        vm.expectRevert(abi.encodeWithSelector(SavingsVault.UnsupportedToken.selector, address(unsupported)));
        vault.setGoal(address(unsupported), 100e6);
    }

    // ─── Goal Progress ─────────────────────────────────────────────────────────

    function testGoalProgressHalfway() public {
        vm.startPrank(alice);
        vault.setGoal(address(usdc), 1_000e6);
        vault.deposit(address(usdc), 500e6);
        vm.stopPrank();
        assertEq(vault.goalProgress(alice, address(usdc)), 5_000);
    }

    function testGoalProgressFull() public {
        vm.startPrank(alice);
        vault.setGoal(address(usdc), 100e6);
        vault.deposit(address(usdc), 100e6);
        vm.stopPrank();
        assertEq(vault.goalProgress(alice, address(usdc)), 10_000);
    }

    function testGoalProgressExceeded() public {
        vm.startPrank(alice);
        vault.setGoal(address(usdc), 100e6);
        vault.deposit(address(usdc), 200e6);
        vm.stopPrank();
        assertEq(vault.goalProgress(alice, address(usdc)), 10_000);
    }

    function testGoalProgressNoGoal() public view {
        assertEq(vault.goalProgress(alice, address(usdc)), 0);
    }

    // ─── View helpers ──────────────────────────────────────────────────────────

    function testGetBalance() public {
        vm.prank(alice);
        vault.deposit(address(eurc), 75e6);
        assertEq(vault.getBalance(alice, address(eurc)), 75e6);
    }

    function testGetGoal() public {
        vm.prank(alice);
        vault.setGoal(address(eurc), 200e6);
        assertEq(vault.getGoal(alice, address(eurc)), 200e6);
    }

    // ─── Isolation — bob's balances don't affect alice's ──────────────────────

    function testUserIsolation() public {
        usdc.mint(bob, 500e6);
        vm.startPrank(bob);
        usdc.approve(address(vault), type(uint256).max);
        vault.deposit(address(usdc), 300e6);
        vm.stopPrank();

        vm.prank(alice);
        vault.deposit(address(usdc), 100e6);

        assertEq(vault.balances(alice, address(usdc)), 100e6);
        assertEq(vault.balances(bob, address(usdc)), 300e6);
    }
}

