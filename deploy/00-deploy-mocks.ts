import { HardhatRuntimeEnvironment } from "hardhat/types";
import {
  DECIMALS,
  developmentChains,
  INITIAL_ANSWER,
} from "../helper-hardhat-config";

async function deployFunc(hre: HardhatRuntimeEnvironment) {
  const { deployments, getNamedAccounts, network } = hre;
  const { deploy, log } = deployments;
  const { deployer } = await getNamedAccounts();
  if (!developmentChains.includes(network.name)) {
    console.log("Not on a development chain");
    return;
  }
  log("Deploying Mocks...");
  const result = await deploy("MockV3Aggregator", {
    from: deployer,
    log: true,
    args: [DECIMALS, INITIAL_ANSWER],
  });
  log("MockV3Aggregator deployed to: ", result.address);
}

deployFunc.tags = ["all", "mocks"];

export default deployFunc;
