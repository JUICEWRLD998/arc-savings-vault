// SPDX-License-Identifier: MIT
pragma solidity ^0.8.30;

import "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

/**
 * @title SavingsVault
 * @notice A permissionless savings vault on Arc Network.
 *         Users can deposit USDC or EURC, set savings goals,
 *         and withdraw at any time — no yield, no admin, no lock-up.
 */
contract SavingsVault is ReentrancyGuard {
    using SafeERC20 for IERC20;

    // ─── Immutables ────────────────────────────────────────────────────────────

    /// @notice Arc Testnet USDC ERC-20 address (6 decimals)
    address public immutable USDC;

    /// @notice Arc Testnet EURC ERC-20 address (6 decimals)
    address public immutable EURC;

    // ─── Storage ───────────────────────────────────────────────────────────────

    /// @notice vault balance per user per token
    mapping(address user => mapping(address token => uint256 amount)) public balances;

    /// @notice savings goal per user per token
    mapping(address user => mapping(address token => uint256 goal)) public goals;

    // ─── Events ────────────────────────────────────────────────────────────────

    event Deposited(address indexed user, address indexed token, uint256 amount);
    event Withdrawn(address indexed user, address indexed token, uint256 amount);
    event GoalSet(address indexed user, address indexed token, uint256 goal);

    // ─── Errors ────────────────────────────────────────────────────────────────

    error UnsupportedToken(address token);
    error InsufficientBalance(uint256 requested, uint256 available);
    error ZeroAmount();

    // ─── Modifiers ─────────────────────────────────────────────────────────────

    modifier onlySupportedToken(address token) {
        if (token != USDC && token != EURC) revert UnsupportedToken(token);
        _;
    }

    // ─── Constructor ───────────────────────────────────────────────────────────

    constructor(address _usdc, address _eurc) {
        USDC = _usdc;
        EURC = _eurc;
    }

    // ─── Write Functions ───────────────────────────────────────────────────────

    /**
     * @notice Deposit `amount` of `token` into the vault.
     *         Caller must approve this contract before depositing.
     * @param token  Address of USDC or EURC.
     * @param amount Amount in token's native decimals (6).
     */
    function deposit(address token, uint256 amount)
        external
        nonReentrant
        onlySupportedToken(token)
    {
        if (amount == 0) revert ZeroAmount();
        balances[msg.sender][token] += amount;
        IERC20(token).safeTransferFrom(msg.sender, address(this), amount);
        emit Deposited(msg.sender, token, amount);
    }

    /**
     * @notice Withdraw `amount` of `token` from the vault back to caller.
     * @param token  Address of USDC or EURC.
     * @param amount Amount in token's native decimals (6).
     */
    function withdraw(address token, uint256 amount)
        external
        nonReentrant
        onlySupportedToken(token)
    {
        if (amount == 0) revert ZeroAmount();
        uint256 userBalance = balances[msg.sender][token];
        if (amount > userBalance) revert InsufficientBalance(amount, userBalance);
        balances[msg.sender][token] -= amount;
        IERC20(token).safeTransfer(msg.sender, amount);
        emit Withdrawn(msg.sender, token, amount);
    }

    /**
     * @notice Set a savings goal for `token`.
     *         A goal of 0 clears the current goal.
     * @param token Address of USDC or EURC.
     * @param goal  Target amount in token's native decimals (6).
     */
    function setGoal(address token, uint256 goal)
        external
        onlySupportedToken(token)
    {
        goals[msg.sender][token] = goal;
        emit GoalSet(msg.sender, token, goal);
    }

    // ─── View Functions ────────────────────────────────────────────────────────

    /// @notice Returns `user`'s vault balance for `token`.
    function getBalance(address user, address token) external view returns (uint256) {
        return balances[user][token];
    }

    /// @notice Returns `user`'s savings goal for `token`.
    function getGoal(address user, address token) external view returns (uint256) {
        return goals[user][token];
    }

    /**
     * @notice Returns savings progress in basis points (0 – 10 000).
     *         0 bps = no goal set or empty vault.
     *         10 000 bps = goal fully reached (or exceeded).
     */
    function goalProgress(address user, address token)
        external
        view
        returns (uint256 bps)
    {
        uint256 goal = goals[user][token];
        if (goal == 0) return 0;
        uint256 balance = balances[user][token];
        if (balance >= goal) return 10_000;
        return (balance * 10_000) / goal;
    }
}

