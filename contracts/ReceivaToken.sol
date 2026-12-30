// SPDX-License-Identifier: MIT
pragma solidity 0.8.30;
import "@openzeppelin/contracts@5.4.0/token/ERC20/ERC20.sol";

/// Single simulated INV-2027-001. One indivisible RCV represents GBP 1 face.
contract ReceivaToken is ERC20 {
    address public immutable issuer = msg.sender;
    uint256 public immutable maturity;
    uint256 public constant FACE = 100000;
    uint256 public issued;
    uint256 public observed;
    bytes32 public evidence;
    mapping(address => bool) public eligible;
    mapping(bytes32 => bool) public used;
    event Eligibility(address indexed holder, bool allowed);
    event Collection(bytes32 indexed digest, uint256 timestamp);
    event PayableRecorded(bytes32 indexed request, address indexed holder, uint256 amount, bytes32 digest);

    constructor(uint256 due) ERC20("Receiva Token", "RCV") {
        maturity = due;
        eligible[msg.sender] = true;
    }
    function decimals() public pure override returns (uint8) { return 0; }
    modifier onlyIssuer() { require(msg.sender == issuer, "issuer only"); _; }

    function qualify(address holder, bool allowed) external onlyIssuer {
        require(holder != address(0), "zero address");
        eligible[holder] = allowed;
        emit Eligibility(holder, allowed);
    }
    function issue(address holder, uint256 amount) external onlyIssuer {
        require(observed == 0 && amount > 0 && issued + amount <= FACE, "issue closed or cap");
        issued += amount;
        _mint(holder, amount);
    }
    // Human issuer attests the simulated full collection. No bank API on chain.
    function attest(bytes32 digest, uint256 at, uint256 collected) external onlyIssuer {
        require(issued == FACE && collected == FACE, "shortfall");
        require(at >= maturity && at > observed && at <= block.timestamp && block.timestamp - at <= 1 days, "invalid time");
        require(digest != bytes32(0), "empty digest");
        evidence = digest;
        observed = at;
        emit Collection(digest, at);
    }
    // The holder signs exact calldata. No operator can burn another holder's units.
    function redeem(bytes32 id, uint256 amount, bytes32 digest, uint256 expiry) external {
        require(!used[id] && id != bytes32(0), "duplicate or empty");
        require(amount > 0 && amount <= 10000, "limit");
        require(observed != 0 && digest == evidence && block.timestamp <= observed + 1 days, "evidence");
        require(block.timestamp <= expiry && expiry <= block.timestamp + 15 minutes, "expiry");
        used[id] = true;
        _burn(msg.sender, amount);
        emit PayableRecorded(id, msg.sender, amount, digest);
    }
    function _update(address from,address to,uint256 amount) internal override {
        require((from == address(0) || eligible[from]) && (to == address(0) || eligible[to]), "ineligible");
        super._update(from,to,amount);
    }
}
