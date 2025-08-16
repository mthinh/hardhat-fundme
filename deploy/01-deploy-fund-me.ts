import { HardhatRuntimeEnvironment } from "hardhat/types";
import { developmentChains, networkConfig } from "../helper-hardhat-config";
import verify from "../utils/verify";

async function deployFunc(hre: HardhatRuntimeEnvironment) {
  const { deployments, getNamedAccounts, network } = hre;
  const { deploy, log } = deployments;
  const { deployer } = await getNamedAccounts();
  const chainId = network.config.chainId!;

  let priceFeedAddress;
  // if the contract doesn't exist, we deploy a mock
  if (developmentChains.includes(network.name)) {
    const priceFeed = await deployments.get("MockV3Aggregator");
    priceFeedAddress = priceFeed.address;
  } else {
    priceFeedAddress = networkConfig[chainId].priceFeedAddress;
  }
  const args = [priceFeedAddress];
  // When going for localhost or hardhat, we want to use a mock
  const fundMe = await deploy("FundMe", {
    from: deployer,
    args: args,
    log: true,
    waitConfirmations: networkConfig[chainId].blockConfirmations || 1,
  });
  log("FundMe deployed to: ", fundMe.address);
  if (
    !developmentChains.includes(network.name) &&
    process.env.ETHERSCAN_API_KEY
  ) {
    await verify(fundMe.address, args);
  }
}

deployFunc.tags = ["all", "fundme"];

export default deployFunc;
