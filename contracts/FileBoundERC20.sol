// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";

/// @notice Simple ERC-20 token that is bound to a specific file hash (bytes32).
/// @dev Intended to be deployed by a factory. Mints initialSupply once in the constructor.
contract FileBoundERC20 is ERC20, Ownable {
    bytes32 public immutable fileHash;

    constructor(
        string memory name_,
        string memory symbol_,
        bytes32 fileHash_,
        address initialReceiver,
        uint256 initialSupply,
        address initialOwner
    ) ERC20(name_, symbol_) Ownable(initialOwner) {
        require(initialOwner != address(0), "OWNER_ZERO");
        require(initialReceiver != address(0), "RECEIVER_ZERO");
        require(initialSupply > 0, "SUPPLY_ZERO");
        fileHash = fileHash_;
        _mint(initialReceiver, initialSupply);
    }
}
