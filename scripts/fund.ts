import { ethers, getNamedAccounts } from "hardhat";
import { FundMe } from "../typechain-types";

async function main() {
  const { deployer } = await getNamedAccounts();
  const fundMe = (await ethers.getContract("FundMe", deployer)) as FundMe;
  console.log("Funding...");
  const transactionResponse = await fundMe.fund({
    value: ethers.parseEther("0.01"),
  });
  await transactionResponse.wait(1);
  console.log(`Funded! Tx hash: ${transactionResponse.hash}`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
