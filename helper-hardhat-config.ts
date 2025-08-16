const networkConfig: Record<
  number,
  { name: string; priceFeedAddress?: string; blockConfirmations?: number }
> = {
  11155111: {
    name: "sepolia",
    priceFeedAddress: "0x694AA1769357215DE4FAC081bf1f309aDC325306",
    blockConfirmations: 6,
  },
  31337: {
    name: "localhost",
    priceFeedAddress: "",
    blockConfirmations: 1,
  },
};

const developmentChains = ["hardhat", "localhost"];

const DECIMALS = 8;
const INITIAL_ANSWER = 2000_00000000; // 8 deciamls

export { networkConfig, developmentChains, DECIMALS, INITIAL_ANSWER };
