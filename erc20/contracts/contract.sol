// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";

contract FileBackedERC20 is ERC20 {
    bool private _inited;
    address public owner;
    bytes32 public fileHash;

    // NOTE: ERC20 name/symbol are normally constructor-only in OZ ERC20.
    // Easiest is: write your own ERC20 that stores name/symbol as storage,
    // OR use OZ ERC20Upgradeable. This is the "shape" of the idea.

    string private _name;
    string private _symbol;

    constructor() ERC20("", "") {}

    function name() public view override returns (string memory) { return _name; }
    function symbol() public view override returns (string memory) { return _symbol; }

    function initialize(
        string memory tokenName,
        string memory tokenSymbol,
        address initialOwner,
        bytes32 _fileHash,
        uint256 initialSupply
    ) external {
        require(!_inited, "ALREADY_INIT");
        _inited = true;

        _name = tokenName;
        _symbol = tokenSymbol;
        owner = initialOwner;
        fileHash = _fileHash;

        _mint(initialOwner, initialSupply);
    }
}
