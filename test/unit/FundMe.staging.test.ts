import { deployments, ethers, getNamedAccounts, network } from "hardhat";
import { developmentChains } from "../../helper-hardhat-config";
import { expect } from "chai";
import { FundMe } from "../../typechain-types";

developmentChains.includes(network.name)
  ? describe.skip
  : describe("FundMe", () => {
      let fundMe: FundMe;
      let deployer: string;
      beforeEach(async () => {
        deployer = (await getNamedAccounts()).deployer;
        // await deployments.fixture(["all"]);
        fundMe = (await ethers.getContract("FundMe", deployer)) as FundMe;
      });

      it("can fund and withdraw", async () => {
        const sendValue = ethers.parseEther("0.001");
        await (await fundMe.fund({ value: sendValue })).wait(1);
        await (await fundMe.withdraw()).wait(1);
        const endingBalance = await ethers.provider.getBalance(fundMe.target);
        expect(endingBalance).to.equal(0);
      });
    });
