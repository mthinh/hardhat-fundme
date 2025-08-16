import { deployments, ethers, getNamedAccounts, network } from "hardhat";
import { FundMe, MockV3Aggregator } from "../../typechain-types";
import { expect } from "chai";
import { developmentChains } from "../../helper-hardhat-config";

!developmentChains.includes(network.name)
  ? describe.skip
  : describe("FundMe", () => {
      let fundMe: FundMe;
      let mockV3Aggregator: MockV3Aggregator;
      let deployer: string;
      beforeEach(async () => {
        // deploy fundMe contract
        // using hardhat-deploy
        deployer = (await getNamedAccounts()).deployer;
        await deployments.fixture(["all"]);
        fundMe = (await ethers.getContract("FundMe", deployer)) as FundMe;
        mockV3Aggregator = await ethers.getContract(
          "MockV3Aggregator",
          deployer
        );
      });

      describe("constructor", () => {
        it("sets the aggreator address correctly", async () => {
          const priceFeedAddress = await fundMe.getPriceFeed();
          expect(priceFeedAddress).to.equal(mockV3Aggregator.target);
        });
      });

      describe("fund", () => {
        it("fails if the amount is less than the minimum", async () => {
          await expect(
            fundMe.fund({ value: ethers.parseEther("0.0001") }) // 0.0001 ETH is less than the minimum of 1 USD
          ).to.be.revertedWithCustomError(fundMe, "FundMe__NotEnoughFunds");
        });

        it("should fund and update the funders array", async () => {
          const sendValue = ethers.parseEther("0.001");
          await fundMe.fund({ value: sendValue });
          const funder = await fundMe.getFunder(0);
          expect(funder).to.equal(deployer);
          expect(await fundMe.getAddressToAmountFunded(deployer)).to.equal(
            sendValue
          );
          // const fundMeBalance = await ethers.provider.getBalance(fundMe.target);
          // expect(fundMeBalance).to.equal(sendValue);
        });
      });

      describe("withdraw", () => {
        beforeEach(async () => {
          await fundMe.fund({ value: ethers.parseEther("1") });
        });

        it("can withdraw ETH from single funder", async () => {
          // arrange
          const startingFundMeBalance = await ethers.provider.getBalance(
            fundMe.target
          );
          const startingDeployerBalance = await ethers.provider.getBalance(
            deployer
          );
          // act
          const transactionResponse = await fundMe.withdraw();
          const receipt = await transactionResponse.wait(1);

          // assert
          const fundMeBalance = await ethers.provider.getBalance(fundMe.target);
          const deployerBalance = await ethers.provider.getBalance(deployer);
          const gasCost = (receipt?.gasUsed || 0n) * (receipt?.gasPrice || 0n);

          expect(fundMeBalance).to.equal(0);
          expect(deployerBalance).to.equal(
            startingDeployerBalance + startingFundMeBalance - gasCost
          );
        });

        it("allows us to withdraw from multiple funders", async () => {
          const accounts = await ethers.getSigners();
          for (let i = 1; i < 6; i++) {
            await fundMe
              .connect(accounts[i])
              .fund({ value: ethers.parseEther("1") });
          }
          const startingFundMeBalance = await ethers.provider.getBalance(
            fundMe.target
          );
          const startingDeployerBalance = await ethers.provider.getBalance(
            deployer
          );
          const transactionResponse = await fundMe.withdraw();
          const receipt = await transactionResponse.wait(1);
          const afterWithdrawFundMeBalance = await ethers.provider.getBalance(
            fundMe.target
          );
          const afterWithdrawDeployerBalance = await ethers.provider.getBalance(
            deployer
          );
          const gasCost = (receipt?.gasUsed || 0n) * (receipt?.gasPrice || 0n);

          expect(afterWithdrawFundMeBalance).to.equal(0);
          expect(afterWithdrawDeployerBalance).to.equal(
            startingDeployerBalance + startingFundMeBalance - gasCost
          );
          // Make sure funders are reset
          expect(fundMe.getFunder(0)).to.be.reverted;

          for (let i = 1; i < 6; i++) {
            expect(
              await fundMe.getAddressToAmountFunded(accounts[i].address)
            ).to.equal(0);
          }
        });

        it("fails if the sender is not the owner", async () => {
          const accounts = await ethers.getSigners();
          const otherAccount = accounts[1];
          await expect(
            fundMe.connect(otherAccount).withdraw()
          ).to.be.revertedWithCustomError(fundMe, "FundMe__NotOwner");
        });
      });

      describe("receive", () => {
        it("fund should be called if the contract receives ETH", async () => {
          const sendValue = ethers.parseEther("0.001");
          const someAccount = (await ethers.getSigners())[1];
          const transactionResponse = await someAccount.sendTransaction({
            to: fundMe.target,
            value: sendValue,
          });
          await transactionResponse.wait(1);
          expect(
            await fundMe.getAddressToAmountFunded(someAccount.address)
          ).to.equal(sendValue);
        });
      });

      describe("cheapWithdraw", () => {
        beforeEach(async () => {
          await fundMe.fund({ value: ethers.parseEther("1") });
        });

        it("can withdraw ETH from single funder", async () => {
          // arrange
          const startingFundMeBalance = await ethers.provider.getBalance(
            fundMe.target
          );
          const startingDeployerBalance = await ethers.provider.getBalance(
            deployer
          );
          // act
          const transactionResponse = await fundMe.cheapWithdraw();
          const receipt = await transactionResponse.wait(1);

          // assert
          const fundMeBalance = await ethers.provider.getBalance(fundMe.target);
          const deployerBalance = await ethers.provider.getBalance(deployer);
          const gasCost = (receipt?.gasUsed || 0n) * (receipt?.gasPrice || 0n);

          expect(fundMeBalance).to.equal(0);
          expect(deployerBalance).to.equal(
            startingDeployerBalance + startingFundMeBalance - gasCost
          );
        });

        it("allows us to withdraw from multiple funders", async () => {
          const accounts = await ethers.getSigners();
          for (let i = 1; i < 6; i++) {
            await fundMe
              .connect(accounts[i])
              .fund({ value: ethers.parseEther("1") });
          }
          const startingFundMeBalance = await ethers.provider.getBalance(
            fundMe.target
          );
          const startingDeployerBalance = await ethers.provider.getBalance(
            deployer
          );
          const transactionResponse = await fundMe.cheapWithdraw();
          const receipt = await transactionResponse.wait(1);
          const afterWithdrawFundMeBalance = await ethers.provider.getBalance(
            fundMe.target
          );
          const afterWithdrawDeployerBalance = await ethers.provider.getBalance(
            deployer
          );
          const gasCost = (receipt?.gasUsed || 0n) * (receipt?.gasPrice || 0n);

          expect(afterWithdrawFundMeBalance).to.equal(0);
          expect(afterWithdrawDeployerBalance).to.equal(
            startingDeployerBalance + startingFundMeBalance - gasCost
          );
          // Make sure funders are reset
          expect(fundMe.getFunder(0)).to.be.reverted;

          for (let i = 1; i < 6; i++) {
            expect(
              await fundMe.getAddressToAmountFunded(accounts[i].address)
            ).to.equal(0);
          }
        });

        it("fails if the sender is not the owner", async () => {
          const accounts = await ethers.getSigners();
          const otherAccount = accounts[1];
          await expect(
            fundMe.connect(otherAccount).cheapWithdraw()
          ).to.be.revertedWithCustomError(fundMe, "FundMe__NotOwner");
        });
      });
    });
