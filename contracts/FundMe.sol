// SPDX-License-Identifier: MIT
pragma solidity 0.8.13;

import "@chainlink/contracts/src/v0.8/shared/interfaces/AggregatorV3Interface.sol";

error FundMe__NotOwner();
error FundMe__NotEnoughFunds();

library PriceConverter {
    function getPrice(
        AggregatorV3Interface priceFeed
    ) internal view returns (uint256) {
        (, int256 price, , , ) = priceFeed.latestRoundData();
        return uint256(price * 1e10);
    }

    function getConversionRate(
        uint256 ethAmount,
        AggregatorV3Interface priceFeed
    ) internal view returns (uint256) {
        uint256 price = getPrice(priceFeed);
        uint256 ethAmountInUsd = (price * ethAmount) / 1e18;
        return ethAmountInUsd;
    }
}

/** // NatSpec
 * @title A contract for crowd funding
 * @author m.thinh
 * @notice This contract is used to demonstrate a sample funding contract
 * @dev This contract uses Chainlink to get the price of ETH
 */
contract FundMe {
    // Type declarations
    using PriceConverter for uint256;

    // State variables
    AggregatorV3Interface private immutable s_priceFeed;
    uint256 private constant MINIMUM_USD = 1 * 1e18;
    address private immutable i_owner;
    address[] private s_funders;
    mapping(address => uint256) private s_addressToAmountFunded;

    // Events
    // event Funded(address indexed funder, uint256 indexed amount);

    // Modifiers
    modifier enoughFunds() {
        if (msg.value.getConversionRate(s_priceFeed) < MINIMUM_USD) {
            revert FundMe__NotEnoughFunds();
        }
        _;
    }

    modifier onlyOwner() {
        if (msg.sender != i_owner) {
            revert FundMe__NotOwner();
        }
        _;
    }

    // Functions
    constructor(address priceFeedAddress) {
        i_owner = msg.sender;
        s_priceFeed = AggregatorV3Interface(priceFeedAddress);
    }

    // Receive function
    receive() external payable {
        fund();
    }

    fallback() external payable {}

    /**
     * @notice This function is used to fund the contract
     * @dev This implements a require check for the minimum amount of ETH to send
     */
    function fund() public payable enoughFunds {
        s_funders.push(msg.sender);
        s_addressToAmountFunded[msg.sender] += msg.value;
    }

    function withdraw() public onlyOwner {
        // Continuing reading from storage is expensive (s_funders.length)
        for (uint256 funderIndex = 0; funderIndex < s_funders.length; funderIndex++) {
            address funder = s_funders[funderIndex];
            s_addressToAmountFunded[funder] = 0; // reset the mapping
        }
        s_funders = new address[](0); // reset the array
        payable(msg.sender).transfer(address(this).balance);
    }

    // Gas saving withdraw function
    function cheapWithdraw() public onlyOwner {
        // reading from memory is cheaper than reading from storage
        address[] memory funders = s_funders;
        for (
            uint256 funderIndex = 0;
            funderIndex < funders.length;
            funderIndex++
        ) {
            address funder = funders[funderIndex];
            s_addressToAmountFunded[funder] = 0; // reset the mapping
        }
        s_funders = new address[](0); // reset the array
        payable(msg.sender).transfer(address(this).balance);
    }

    // Getter functions
    function getOwner() public view returns (address) {
        return i_owner;
    }

    function getFunder(uint256 index) public view returns (address) {
        return s_funders[index];
    }
    
    function getAddressToAmountFunded(address funder) public view returns (uint256) {
        return s_addressToAmountFunded[funder];
    }

    function getPriceFeed() public view returns (AggregatorV3Interface) {
        return s_priceFeed;
    }
}
