// src/server/api.ts
import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";

// src/server/routes.ts
import { Router as Router2 } from "express";
import crypto5 from "crypto";
import jwt2 from "jsonwebtoken";
import bcrypt2 from "bcryptjs";

// src/server/db.ts
import fs2 from "fs";
import path2 from "path";
import bcrypt from "bcryptjs";

// src/data/defaultMeals.ts
var INITIAL_MEALS = [
  {
    code: "Sale-01",
    name: "Sale-01",
    category: "standard",
    ingredients: "\u0642\u0637\u0639\u0629 \u062C\u0627\u062A\u0648\u0647 \u0645\u063A\u0644\u0641\u0629 + \u0628\u064A\u062A\u064A \u0628\u0627\u0646 \u062C\u0628\u0646\u0629 \u0631\u0648\u0645\u064A \u0643\u0631\u064A\u0645\u064A + \u0628\u0627\u062A\u0648\u0646 \u0633\u0627\u0644\u064A\u0647 + \u0639\u0635\u064A\u0631 \u062C\u0647\u064A\u0646\u0629 + \u0634\u0648\u0643\u0629 \u0648\u0645\u0646\u062F\u064A\u0644",
    distributorPrice: 45,
    factoryPrice: 30,
    hasJuice: true,
    isActive: true,
    image: "/assets/meals/sale-01.jpg"
  },
  {
    code: "Sale-02",
    name: "Sale-02",
    category: "standard",
    ingredients: "\u0642\u0637\u0639\u0629 \u062C\u0627\u062A\u0648\u0647 \u0645\u063A\u0644\u0641\u0629 + \u0628\u064A\u062A\u064A \u0628\u0627\u0646 \u062C\u0628\u0646\u0629 \u0631\u0648\u0645\u064A \u0643\u0631\u064A\u0645\u064A + \u0645\u064A\u0646\u064A \u0628\u064A\u062A\u0632\u0627 + \u0628\u0627\u062A\u0648\u0646 \u0633\u0627\u0644\u064A\u0647 + \u0639\u0635\u064A\u0631 \u062C\u0647\u064A\u0646\u0629 + \u0634\u0648\u0643\u0629 \u0648\u0645\u0646\u062F\u064A\u0644",
    distributorPrice: 46,
    factoryPrice: 31,
    hasJuice: true,
    isActive: true,
    image: "/assets/meals/sale-02.jpg"
  },
  {
    code: "Sale-03",
    name: "Sale-03",
    category: "standard",
    ingredients: "\u0642\u0637\u0639\u0629 \u062C\u0627\u062A\u0648\u0647 \u0645\u063A\u0644\u0641\u0629 + \u0628\u064A\u062A\u064A \u0628\u0627\u0646 \u062C\u0628\u0646\u0629 \u0631\u0648\u0645\u064A \u0643\u0631\u064A\u0645\u064A + \u0628\u064A\u062A\u064A \u0628\u0627\u0646 \u062C\u0628\u0646\u0629 \u0641\u064A\u062A\u0627/\u0628\u0633\u0637\u0631\u0645\u0629 + \u0639\u0635\u064A\u0631 \u062C\u0647\u064A\u0646\u0629 + \u0634\u0648\u0643\u0629 \u0648\u0645\u0646\u062F\u064A\u0644",
    distributorPrice: 47,
    factoryPrice: 32,
    hasJuice: true,
    isActive: true,
    image: "/assets/meals/sale-03.jpg"
  },
  {
    code: "Sale-04",
    name: "Sale-04",
    category: "standard",
    ingredients: "\u0642\u0637\u0639\u0629 \u062C\u0627\u062A\u0648\u0647 \u0645\u063A\u0644\u0641\u0629 + \u0628\u0627\u062A\u064A\u0647 \u0628\u0627\u0644\u0632\u0628\u062F\u0629 \u0628\u0623\u0637\u0639\u0645\u0629 + \u062C\u0628\u0646\u0629 \u0631\u0648\u0645\u064A \u0643\u0631\u064A\u0645\u064A/\u0632\u064A\u062A\u0648\u0646/\u0641\u064A\u062A\u0627/\u0628\u0633\u0637\u0631\u0645\u0629 + \u0639\u0635\u064A\u0631 \u062C\u0647\u064A\u0646\u0629 + \u0634\u0648\u0643\u0629 \u0648\u0645\u0646\u062F\u064A\u0644",
    distributorPrice: 49,
    factoryPrice: 34,
    hasJuice: true,
    isActive: true,
    image: "/assets/meals/sale-04.jpg"
  },
  {
    code: "Sale-05",
    name: "Sale-05",
    category: "standard",
    ingredients: "\u0642\u0637\u0639\u0629 \u062C\u0627\u062A\u0648\u0647 \u0645\u063A\u0644\u0641\u0629 + \u0641\u0631\u0646\u0633\u0627\u0648\u064A \u0644\u0627\u0646\u0634\u0648\u0646 \u0643\u0648\u0631\u062F\u0646 \u0628\u064A\u0641/\u0628\u0633\u0637\u0631\u0645\u0629 + \u0639\u0635\u064A\u0631 \u062C\u0647\u064A\u0646\u0629 + \u0634\u0648\u0643\u0629 \u0648\u0645\u0646\u062F\u064A\u0644",
    distributorPrice: 51,
    factoryPrice: 36,
    hasJuice: true,
    isActive: true,
    image: "/assets/meals/sale-05.jpg"
  },
  {
    code: "Sale-06",
    name: "Sale-06",
    category: "standard",
    ingredients: "\u0642\u0637\u0639\u0629 \u062C\u0627\u062A\u0648\u0647 \u0645\u063A\u0644\u0641\u0629 + \u0628\u064A\u062A\u064A \u0628\u0627\u0646 \u062C\u0628\u0646\u0629 \u0631\u0648\u0645\u064A + \u0628\u064A\u062A\u064A \u0628\u0627\u0646 \u0644\u0627\u0646\u0634\u0648\u0646 \u0643\u0648\u0631\u062F\u0646 \u0628\u064A\u0641 + \u0639\u0635\u064A\u0631 \u062C\u0647\u064A\u0646\u0629 + \u0634\u0648\u0643\u0629 \u0648\u0645\u0646\u062F\u064A\u0644",
    distributorPrice: 52,
    factoryPrice: 37,
    hasJuice: true,
    isActive: true,
    image: "/assets/meals/sale-06.jpg"
  },
  {
    code: "Sale-07",
    name: "Sale-07",
    category: "standard",
    ingredients: "\u0642\u0637\u0639\u0629 \u062C\u0627\u062A\u0648\u0647 \u0645\u063A\u0644\u0641\u0629 + \u0641\u0631\u0646\u0633\u0627\u0648\u064A \u062C\u0628\u0646\u0629 \u0631\u0648\u0645\u064A + \u0639\u0635\u064A\u0631 \u062C\u0647\u064A\u0646\u0629 + \u0634\u0648\u0643\u0629 \u0648\u0645\u0646\u062F\u064A\u0644",
    distributorPrice: 52,
    factoryPrice: 37,
    hasJuice: true,
    isActive: true,
    image: "/assets/meals/sale-07.jpg"
  },
  {
    code: "Sale-08",
    name: "Sale-08",
    category: "standard",
    ingredients: "\u0642\u0637\u0639\u0629 \u062C\u0627\u062A\u0648\u0647 \u0645\u063A\u0644\u0641\u0629 + \u0641\u0631\u0646\u0633\u0627\u0648\u064A \u062A\u0631\u0643\u064A \u0645\u062F\u062E\u0646 + \u0639\u0635\u064A\u0631 \u062C\u0647\u064A\u0646\u0629 + \u0634\u0648\u0643\u0629 \u0648\u0645\u0646\u062F\u064A\u0644",
    distributorPrice: 53,
    factoryPrice: 38,
    hasJuice: true,
    isActive: true,
    image: "/assets/meals/sale-08.jpg"
  },
  {
    code: "Sale-09",
    name: "Sale-09",
    category: "standard",
    ingredients: "\u0642\u0637\u0639\u0629 \u062C\u0627\u062A\u0648\u0647 \u0645\u063A\u0644\u0641\u0629 + \u0628\u064A\u062A\u064A \u0628\u0627\u0646 \u062C\u0628\u0646\u0629 \u0631\u0648\u0645\u064A + \u0628\u064A\u062A\u064A \u0628\u0627\u0646 \u062A\u0631\u0643\u064A \u0645\u062F\u062E\u0646 + \u0639\u0635\u064A\u0631 \u062C\u0647\u064A\u0646\u0629 + \u0634\u0648\u0643\u0629 \u0648\u0645\u0646\u062F\u064A\u0644",
    distributorPrice: 55,
    factoryPrice: 40,
    hasJuice: true,
    isActive: true,
    image: "/assets/meals/sale-09.jpg"
  },
  {
    code: "Sale-10",
    name: "Sale-10",
    category: "standard",
    ingredients: "\u0642\u0637\u0639\u0629 \u062C\u0627\u062A\u0648\u0647 \u0645\u063A\u0644\u0641\u0629 + \u0641\u0631\u0646\u0633\u0627\u0648\u064A \u0643\u0641\u062A\u0629 \u0645\u0634\u0648\u064A\u0629 + \u0639\u0635\u064A\u0631 \u062C\u0647\u064A\u0646\u0629 + \u0634\u0648\u0643\u0629 \u0648\u0645\u0646\u062F\u064A\u0644",
    distributorPrice: 57,
    factoryPrice: 42,
    hasJuice: true,
    isActive: true,
    image: "/assets/meals/sale-10.jpg"
  },
  {
    code: "Sale-11",
    name: "Sale-11",
    category: "standard",
    ingredients: "\u0642\u0637\u0639\u0629 \u062C\u0627\u062A\u0648\u0647 \u0645\u063A\u0644\u0641\u0629 + \u0641\u0631\u0646\u0633\u0627\u0648\u064A \u0628\u0627\u0646\u064A\u0647 + \u0639\u0635\u064A\u0631 \u062C\u0647\u064A\u0646\u0629 + \u0634\u0648\u0643\u0629 \u0648\u0645\u0646\u062F\u064A\u0644",
    distributorPrice: 57,
    factoryPrice: 42,
    hasJuice: true,
    isActive: true,
    image: "/assets/meals/sale-11.jpg"
  },
  {
    code: "Sale-12",
    name: "Sale-12",
    category: "standard",
    ingredients: "\u0642\u0637\u0639\u0629 \u062C\u0627\u062A\u0648\u0647 \u0645\u063A\u0644\u0641\u0629 + \u0641\u0631\u0646\u0633\u0627\u0648\u064A \u062C\u0628\u0646\u0629 \u0631\u0648\u0645\u064A + \u0641\u0631\u0646\u0633\u0627\u0648\u064A \u0644\u0627\u0646\u0634\u0648\u0646 \u0628\u0633\u0637\u0631\u0645\u0629 + \u0639\u0635\u064A\u0631 \u062C\u0647\u064A\u0646\u0629 + \u0634\u0648\u0643\u0629 \u0648\u0645\u0646\u062F\u064A\u0644",
    distributorPrice: 59,
    factoryPrice: 44,
    hasJuice: true,
    isActive: true,
    image: "/assets/meals/sale-12.jpg"
  },
  {
    code: "Sale-13",
    name: "Sale-13",
    category: "standard",
    ingredients: "\u0642\u0637\u0639\u0629 \u062C\u0627\u062A\u0648\u0647 \u0645\u063A\u0644\u0641\u0629 + \u0628\u064A\u062A\u064A \u0628\u0627\u0646 \u0628\u0627\u0646\u064A\u0647 \u0628\u0644\u062F\u064A + \u0628\u064A\u062A\u064A \u0628\u0627\u0646 \u062C\u0628\u0646\u0629 \u0631\u0648\u0645\u064A + \u0639\u0635\u064A\u0631 \u062C\u0647\u064A\u0646\u0629 + \u0634\u0648\u0643\u0629 \u0648\u0645\u0646\u062F\u064A\u0644",
    distributorPrice: 60,
    factoryPrice: 45,
    hasJuice: true,
    isActive: true,
    image: "/assets/meals/sale-13.jpg"
  },
  {
    code: "Sale-14",
    name: "Sale-14",
    category: "standard",
    ingredients: "\u0642\u0637\u0639\u0629 \u062C\u0627\u062A\u0648\u0647 \u0645\u063A\u0644\u0641\u0629 + \u0628\u064A\u062A\u064A \u0628\u0627\u0646 \u0643\u0641\u062A\u0629 \u0645\u0634\u0648\u064A\u0629 + \u0628\u064A\u062A\u064A \u0628\u0627\u0646 \u062C\u0628\u0646\u0629 \u0631\u0648\u0645\u064A + \u0639\u0635\u064A\u0631 \u062C\u0647\u064A\u0646\u0629 + \u0634\u0648\u0643\u0629 \u0648\u0645\u0646\u062F\u064A\u0644",
    distributorPrice: 60,
    factoryPrice: 45,
    hasJuice: true,
    isActive: true,
    image: "/assets/meals/sale-14.jpg"
  },
  {
    code: "Sale-15",
    name: "Sale-15",
    category: "standard",
    ingredients: "\u0628\u064A\u062A\u064A \u0628\u0627\u0646 \u0643\u0641\u062A\u0629 \u0645\u0634\u0648\u064A\u0629 + \u0628\u064A\u062A\u064A \u0628\u0627\u0646 \u062C\u0628\u0646\u0629 \u0631\u0648\u0645\u064A + \u0628\u064A\u062A\u064A \u0628\u0627\u0646 \u0644\u0627\u0646\u0634\u0648\u0646/\u0628\u0633\u0637\u0631\u0645\u0629/\u062A\u0631\u0643\u064A \u0645\u062F\u062E\u0646 + \u0639\u0635\u064A\u0631 \u0628\u062E\u064A\u0631\u0629 + \u0634\u0648\u0643\u0629 \u0648\u0645\u0646\u062F\u064A\u0644",
    distributorPrice: 60,
    factoryPrice: 45,
    hasJuice: true,
    isActive: true,
    image: "/assets/meals/sale-15.jpg"
  },
  {
    code: "Sale-16",
    name: "Sale-16",
    category: "standard",
    ingredients: "\u0642\u0637\u0639\u0629 \u062C\u0627\u062A\u0648\u0647 \u0645\u063A\u0644\u0641\u0629 + \u0641\u0631\u0646\u0633\u0627\u0648\u064A \u062C\u0628\u0646\u0629 \u0631\u0648\u0645\u064A + \u0641\u0631\u0646\u0633\u0627\u0648\u064A \u062A\u0631\u0643\u064A \u0645\u062F\u062E\u0646 + \u0639\u0635\u064A\u0631 \u062C\u0647\u064A\u0646\u0629 + \u0634\u0648\u0643\u0629 \u0648\u0645\u0646\u062F\u064A\u0644",
    distributorPrice: 61,
    factoryPrice: 46,
    hasJuice: true,
    isActive: true,
    image: "/assets/meals/sale-16.jpg"
  },
  {
    code: "Sale-17",
    name: "Sale-17",
    category: "standard",
    ingredients: "\u0642\u0637\u0639\u0629 \u062C\u0627\u062A\u0648\u0647 \u0645\u063A\u0644\u0641\u0629 + \u0628\u064A\u062A\u064A \u0628\u0627\u0646 \u0628\u0627\u0646\u064A\u0647 \u0628\u0644\u062F\u064A + \u0628\u064A\u062A\u064A \u0628\u0627\u0646 \u0643\u0641\u062A\u0629 \u0645\u0634\u0648\u064A\u0629 + \u0639\u0635\u064A\u0631 \u062C\u0647\u064A\u0646\u0629 + \u0634\u0648\u0643\u0629 \u0648\u0645\u0646\u062F\u064A\u0644",
    distributorPrice: 64,
    factoryPrice: 49,
    hasJuice: true,
    isActive: true,
    image: "/assets/meals/sale-17.jpg"
  },
  {
    code: "Sale-18",
    name: "Sale-18",
    category: "standard",
    ingredients: "\u0642\u0637\u0639\u0629 \u062C\u0627\u062A\u0648\u0647 \u0645\u063A\u0644\u0641\u0629 + \u0641\u0631\u0646\u0633\u0627\u0648\u064A \u0628\u0627\u0646\u064A\u0647 + \u0641\u0631\u0646\u0633\u0627\u0648\u064A \u062C\u0628\u0646\u0629 \u0631\u0648\u0645\u064A + \u0639\u0635\u064A\u0631 \u062C\u0647\u064A\u0646\u0629 + \u0634\u0648\u0643\u0629 \u0648\u0645\u0646\u062F\u064A\u0644",
    distributorPrice: 73,
    factoryPrice: 53,
    hasJuice: true,
    isActive: true,
    image: "/assets/meals/sale-18.jpg"
  },
  {
    code: "Sale-19",
    name: "Sale-19",
    category: "standard",
    ingredients: "\u0642\u0637\u0639\u0629 \u062C\u0627\u062A\u0648\u0647 \u0645\u063A\u0644\u0641\u0629 + \u0641\u0631\u0646\u0633\u0627\u0648\u064A \u0643\u0641\u062A\u0629 \u0645\u0634\u0648\u064A\u0629 + \u0641\u0631\u0646\u0633\u0627\u0648\u064A \u062C\u0628\u0646\u0629 \u0631\u0648\u0645\u064A + \u0639\u0635\u064A\u0631 \u062C\u0647\u064A\u0646\u0629 + \u0634\u0648\u0643\u0629 \u0648\u0645\u0646\u062F\u064A\u0644",
    distributorPrice: 73,
    factoryPrice: 53,
    hasJuice: true,
    isActive: true,
    image: "/assets/meals/sale-19.jpg"
  },
  {
    code: "Sale-20",
    name: "Sale-20",
    category: "standard",
    ingredients: "\u0642\u0637\u0639\u0629 \u062C\u0627\u062A\u0648\u0647 \u0645\u063A\u0644\u0641\u0629 + \u0641\u0631\u0646\u0633\u0627\u0648\u064A \u0643\u0641\u062A\u0629 \u0645\u0634\u0648\u064A\u0629 + \u0641\u0631\u0646\u0633\u0627\u0648\u064A \u0628\u0627\u0646\u064A\u0647 + \u0639\u0635\u064A\u0631 \u062C\u0647\u064A\u0646\u0629 + \u0634\u0648\u0643\u0629 \u0648\u0645\u0646\u062F\u064A\u0644",
    distributorPrice: 85,
    factoryPrice: 60,
    hasJuice: true,
    isActive: true,
    image: "/assets/meals/sale-20.jpg"
  }
];
var CELEBRE_CONFIG = {
  name: "C\xC9L\xC8BRE CATERING",
  arabicName: "\u0633\u064A\u0644\u064A\u0628\u0631\u064A \u0644\u0625\u062F\u0627\u0631\u0629 \u0643\u0627\u062A\u0631\u064A\u0646\u062C \u0627\u0644\u0645\u0646\u0627\u0633\u0628\u0627\u062A",
  tagline: "\u0643\u0644 \u0645\u0646\u0627\u0633\u0628\u0629.. \u0623\u062D\u0644\u0649 \u0645\u0639 \u0633\u064A\u0644\u064A\u0628\u0631\u064A",
  hotline: "01284484868",
  phoneFormatted: "0128 448 4868",
  whatsappNumber: "201284484868",
  domain: "https://celebre-eg.com",
  logoUrl: "/assets/brand/celebre-plate-logo.jpg",
  boxImage: "/assets/aistudio/________________69afd9d6.jpg",
  socials: {
    facebook: "https://www.facebook.com/celebre.catering",
    tiktok: "https://www.tiktok.com/@celebre.catering",
    instagram: "https://www.instagram.com/celebre.catering"
  },
  drinkAdjustments: {
    noJuiceDiscount: 5,
    juicePackageCost: 1,
    // 1 EGP package cost deduction
    factoryNoJuiceDiscount: 6,
    // 5 EGP juice + 1 EGP package = -6 EGP from factory
    pepsiExtra: 12,
    factoryPepsiAddition: 12
  },
  orientalSweetAdjustments: {
    addWithJuiceCustomer: 20,
    addWithJuiceFactory: 10,
    replaceJuiceCustomer: 15,
    replaceJuiceFactory: 5
  }
};
var ORIENTAL_SWEET_CONFIG = {
  add_with_juice: {
    distributorAddition: 20,
    factoryAddition: 10,
    customerLabel: "\u0625\u0636\u0627\u0641\u0629 \u0642\u0637\u0639\u0629 \u0634\u0631\u0642\u064A \u0645\u0639 \u0627\u0644\u0639\u0635\u064A\u0631 (+20 \u062C)",
    factoryLabel: "\u0625\u0636\u0627\u0641\u0629 \u0642\u0637\u0639\u0629 \u0634\u0631\u0642\u064A \u0645\u0639 \u0627\u0644\u0639\u0635\u064A\u0631 (+10 \u062C \u0644\u0644\u0645\u0635\u0646\u0639)"
  },
  replace_juice: {
    distributorAddition: 15,
    factoryAddition: 5,
    customerLabel: "\u0627\u0633\u062A\u0628\u062F\u0627\u0644 \u0627\u0644\u0639\u0635\u064A\u0631 \u0628\u0642\u0637\u0639\u0629 \u0634\u0631\u0642\u064A (+15 \u062C)",
    factoryLabel: "\u0627\u0633\u062A\u0628\u062F\u0627\u0644 \u0627\u0644\u0639\u0635\u064A\u0631 \u0628\u0642\u0637\u0639\u0629 \u0634\u0631\u0642\u064A (+5 \u062C \u0644\u0644\u0645\u0635\u0646\u0639)"
  },
  none: {
    distributorAddition: 0,
    factoryAddition: 0,
    customerLabel: "\u0628\u062F\u0648\u0646 \u0642\u0637\u0639\u0629 \u0634\u0631\u0642\u064A",
    factoryLabel: "\u0628\u062F\u0648\u0646 \u0642\u0637\u0639\u0629 \u0634\u0631\u0642\u064A"
  }
};

// src/lib/prisma.ts
import fs from "fs";
import path from "path";
import { createRequire } from "module";

// src/server/safeLogger.ts
function sanitizeText(text) {
  if (!text || typeof text !== "string") return "";
  return text.replace(/postgres(ql)?:\/\/([^:@]+):([^@]+)@/gi, "postgresql://$2:***@").replace(/mysql:\/\/([^:@]+):([^@]+)@/gi, "mysql://$2:***@").replace(/mongodb(\+srv)?:\/\/([^:@]+):([^@]+)@/gi, "mongodb://$2:***@").replace(/(?:\+?20|0)?1[0125]\d{8}/g, "01*********").replace(/Bearer\s+[A-Za-z0-9-_=]+\.[A-Za-z0-9-_=]+\.?[A-Za-z0-9-_.+/=]*/gi, "Bearer [REDACTED_JWT]").replace(/eyJ[A-Za-z0-9-_=]{10,}\.[A-Za-z0-9-_=]{10,}\.?[A-Za-z0-9-_.+/=]*/g, "[REDACTED_JWT]").replace(/(["']?password["']?\s*:\s*["'])[^"']+([^"']*["'])/gi, "$1***$2").replace(/(["']?passwordHash["']?\s*:\s*["'])[^"']+([^"']*["'])/gi, "$1***$2").replace(/(["']?secret["']?\s*:\s*["'])[^"']+([^"']*["'])/gi, "$1***$2");
}
function sanitizeError(err, context) {
  if (!err) {
    return {
      errorName: "UnknownError",
      errorMessage: "Unknown error occurred",
      context,
      timestamp: (/* @__PURE__ */ new Date()).toISOString()
    };
  }
  const errorName = err.name || "Error";
  const errorCode = err.code || err.errorCode || void 0;
  const clientVersion = err.clientVersion || void 0;
  const rawMessage = typeof err.message === "string" ? err.message : String(err);
  const errorMessage = sanitizeText(rawMessage);
  let stackTrace = void 0;
  if (typeof err.stack === "string") {
    stackTrace = sanitizeText(err.stack);
  }
  let errorMeta = void 0;
  if (err.meta && typeof err.meta === "object") {
    try {
      const stringified = JSON.stringify(err.meta);
      errorMeta = JSON.parse(sanitizeText(stringified));
    } catch {
      errorMeta = "[Unserializable Meta]";
    }
  }
  return {
    errorName,
    errorCode,
    errorMessage,
    errorMeta,
    stackTrace,
    clientVersion,
    context,
    timestamp: (/* @__PURE__ */ new Date()).toISOString()
  };
}
function logServerError(err, context) {
  const sanitized = sanitizeError(err, context);
  console.error(`[CELEBRE_SERVER_ERROR][${sanitized.context || "General"}]:`, {
    errorName: sanitized.errorName,
    errorCode: sanitized.errorCode,
    errorMessage: sanitized.errorMessage,
    errorMeta: sanitized.errorMeta,
    clientVersion: sanitized.clientVersion,
    timestamp: sanitized.timestamp,
    stackTrace: sanitized.stackTrace
  });
  return sanitized;
}

// src/lib/prisma.ts
var require2 = createRequire(import.meta.url);
var SUPABASE_ROOT_CA = `-----BEGIN CERTIFICATE-----
MIIDzzCCAregAwIBAgIUBhalAwMQ7BA1NH7td4msPPwxHzowDQYJKoZIhvcNAQEL
BQAwazELMAkGA1UEBhMCVVMxEDAOBgNVBAgMB0RlbHdhcmUxEzARBgNVBAcMCk5l
dyBDYXN0bGUxFTATBgNVBAoMDFN1cGFiYXNlIEluYzEeMBwGA1UEAwwVU3VwYWJh
c2UgUm9vdCAyMDIxIENBMB4XDTIzMTAyNDA3NTM0NVoXDTMzMTAyMTA3NTM0NVow
czELMAkGA1UEBhMCVVMxEDAOBgNVBAgMB0RlbHdhcmUxEzARBgNVBAcMCk5ldyBD
YXN0bGUxFTATBgNVBAoMDFN1cGFiYXNlIEluYzEmMCQGA1UEAwwdU3VwYWJhc2Ug
SW50ZXJtZWRpYXRlIDIwMjEgQ0EwggEiMA0GCSqGSIb3DQEBAQUAA4IBDwAwggEK
AoIBAQDOAMhXirH+EGIn8GaDp8T53rEogf7kM8OKW2uQ5yU/wxPa+w8BXgTzWy3W
JDAUhZE78oUtAd9kk5zKPrLXoT3W61PPnOc/9dceL5gB7/78m7EKCySziAA2c8vR
fnYPfznedDXi2lryttSYmMf2qbZDErAxwJDUm6cyq+HLAfb2qUH28u6jP8I9GDtG
PkQnjqtiRXEKjbTc/ntqCQrhtFK02mHkMSju7nEpkNYryunv5n/c9mrRY9/8GwmP
3uSZz3CQ8yQ/E0f8T9gCca2TcKuTQmW2pQqtHv1MuZ3jfJE5Nr9+Fap5kdzDJtdf
BdKofVNZlnYIru5yhUZywY3xYFfHAgMBAAGjYzBhMA8GA1UdEwEB/wQFMAMBAf8w
DgYDVR0PAQH/BAQDAgEGMB0GA1UdDgQWBBQVoFMuvXJ9Yv+QJr6/GJX0Z0VA+jAf
BgNVHSMEGDAWgBSo17l2N9gs7ZISJp4OMiTVLWlGLDANBgkqhkiG9w0BAQsFAAOC
AQEAcjxkXf4FIEbJEBmMAuh313ua6btovY0apR+gP8NfLZmjUh0q9Oc7TmMVRtuW
JIL9jlEMqw0Y4PP3+//pSvMiaxqaGhmXsgrd3w1B5vQnaASuerra3UhFX9CJnpMd
jGxaXipY8zJa602lEwzD24wrKriRRqOhX2NRLHeQuTkQiQgFTnDx1pJhqZ78hnKX
ccaawiv1PA2Tl253LdQaYv6VcJ5mh1jobznRBkfHen2kDgt17YKJW3ttLzaCMiLu
5iqgXEf0E58pLZE5e2jutI7oEHFH7KTAPG5Xguoyond/HSq4bTK31lVva3S7Du87
cCQq7WEcSzy2kH6DWMkWoF0zbg==
-----END CERTIFICATE-----
-----BEGIN CERTIFICATE-----
MIIDxDCCAqygAwIBAgIUbLxMod62P2ktCiAkxnKJwtE9VPYwDQYJKoZIhvcNAQEL
BQAwazELMAkGA1UEBhMCVVMxEDAOBgNVBAgMB0RlbHdhcmUxEzARBgNVBAcMCk5l
dyBDYXN0bGUxFTATBgNVBAoMDFN1cGFiYXNlIEluYzEeMBwGA1UEAwwVU3VwYWJh
c2UgUm9vdCAyMDIxIENBMB4XDTIxMDQyODEwNTY1M1oXDTMxMDQyNjEwNTY1M1ow
azELMAkGA1UEBhMCVVMxEDAOBgNVBAgMB0RlbHdhcmUxEzARBgNVBAcMCk5ldyBD
YXN0bGUxFTATBgNVBAoMDFN1cGFiYXNlIEluYzEeMBwGA1UEAwwVU3VwYWJhc2Ug
Um9vdCAyMDIxIENBMIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEAqQXW
QyHOB+qR2GJobCq/CBmQ40G0oDmCC3mzVnn8sv4XNeWtE5XcEL0uVih7Jo4Dkx1Q
DmGHBH1zDfgs2qXiLb6xpw/CKQPypZW1JssOTMIfQppNQ87K75Ya0p25Y3ePS2t2
GtvHxNjUV6kjOZjEn2yWEcBdpOVCUYBVFBNMB4YBHkNRDa/+S4uywAoaTWnCJLUi
cvTlHmMw6xSQQn1UfRQHk50DMCEJ7Cy1RxrZJrkXXRP3LqQL2ijJ6F4yMfh+Gyb4
O4XajoVj/+R4GwywKYrrS8PrSNtwxr5StlQO8zIQUSMiq26wM8mgELFlS/32Uclt
NaQ1xBRizkzpZct9DwIDAQABo2AwXjALBgNVHQ8EBAMCAQYwHQYDVR0OBBYEFKjX
uXY32CztkhImng4yJNUtaUYsMB8GA1UdIwQYMBaAFKjXuXY32CztkhImng4yJNUt
aUYsMA8GA1UdEwEB/wQFMAMBAf8wDQYJKoZIhvcNAQELBQADggEBAB8spzNn+4VU
tVxbdMaX+39Z50sc7uATmus16jmmHjhIHz+l/9GlJ5KqAMOx26mPZgfzG7oneL2b
VW+WgYUkTT3XEPFWnTp2RJwQao8/tYPXWEJDc0WVQHrpmnWOFKU/d3MqBgBm5y+6
jB81TU/RG2rVerPDWP+1MMcNNy0491CTL5XQZ7JfDJJ9CCmXSdtTl4uUQnSuv/Qx
Cea13BX2ZgJc7Au30vihLhub52De4P/4gonKsNHYdbWjg7OWKwNv/zitGDVDB9Y2
CMTyZKG3XEu5Ghl1LEnI3QmEKsqaCLv12BnVjbkSeZsMnevJPs1Ye6TjjJwdik5P
o/bKiIz+Fq8=
-----END CERTIFICATE-----`;
function getCaCertPath() {
  const possiblePaths = [
    path.resolve(process.cwd(), "data", "supabase-ca.pem"),
    path.resolve(process.cwd(), "certs", "supabase-ca.pem"),
    path.resolve("/tmp", "supabase-ca.pem")
  ];
  for (const p of possiblePaths) {
    try {
      if (fs.existsSync(p) && fs.statSync(p).size > 500) return p;
    } catch {
    }
  }
  const tmpPath = path.resolve("/tmp", "supabase-ca.pem");
  try {
    fs.writeFileSync(tmpPath, SUPABASE_ROOT_CA, "utf8");
    return tmpPath;
  } catch {
    return possiblePaths[0];
  }
}
var globalForPrisma = globalThis;
var prismaInstance = null;
var prismaInitFailed = false;
function formatDatabaseUrl(rawUrl) {
  try {
    const url = new URL(rawUrl);
    if (url.port === "6543" || url.hostname.includes("pooler.supabase.com")) {
      if (!url.searchParams.has("pgbouncer")) {
        url.searchParams.set("pgbouncer", "true");
      }
      if (!url.searchParams.has("connection_limit")) {
        url.searchParams.set("connection_limit", "1");
      }
      if (!url.searchParams.has("connect_timeout")) {
        url.searchParams.set("connect_timeout", "15");
      }
      if (!url.searchParams.has("sslmode")) {
        url.searchParams.set("sslmode", "require");
      }
      if (!url.searchParams.has("sslrootcert")) {
        const caPath = getCaCertPath();
        url.searchParams.set("sslrootcert", caPath);
      }
    }
    return url.toString();
  } catch {
    return rawUrl;
  }
}
function getSafeConnectionMetadata() {
  const raw = process.env.DATABASE_URL;
  if (!raw) {
    return { configured: false };
  }
  try {
    const url = new URL(raw);
    const username = url.username || "";
    const maskedUser = username.length > 12 ? `${username.slice(0, 10)}...${username.slice(-3)}` : username;
    return {
      configured: true,
      host: url.hostname,
      port: url.port || "5432",
      database: url.pathname.replace(/^\//, "") || "postgres",
      userPrefix: maskedUser || "unknown",
      isPoolerPort: url.port === "6543",
      hasPgbouncer: url.searchParams.has("pgbouncer"),
      hasSslmode: url.searchParams.has("sslmode"),
      sslmodeValue: url.searchParams.get("sslmode") || "default"
    };
  } catch {
    return { configured: true, error: "invalid_url_syntax" };
  }
}
function getPrismaClient() {
  if (globalForPrisma.prisma) {
    return globalForPrisma.prisma;
  }
  if (prismaInstance) {
    return prismaInstance;
  }
  const rawUrl = process.env.DATABASE_URL;
  if (!rawUrl) {
    return null;
  }
  if (prismaInitFailed) {
    return null;
  }
  try {
    let PrismaClientClass;
    try {
      const clientModule = require2("@prisma/client");
      PrismaClientClass = clientModule?.PrismaClient;
    } catch {
      return null;
    }
    if (!PrismaClientClass) {
      return null;
    }
    const formattedUrl = formatDatabaseUrl(rawUrl);
    prismaInstance = new PrismaClientClass({
      datasources: {
        db: {
          url: formattedUrl
        }
      },
      log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"]
    });
    if (process.env.NODE_ENV !== "production") {
      globalForPrisma.prisma = prismaInstance;
    }
    return prismaInstance;
  } catch (err) {
    prismaInitFailed = true;
    logServerError(err, "Prisma.Client.Initialization");
    return null;
  }
}
var prisma = new Proxy({}, {
  get(_target, prop) {
    const client = getPrismaClient();
    if (!client) {
      if (prop === "$connect") {
        return async () => {
          throw new Error("DATABASE_URL is not configured or Prisma client initialization failed");
        };
      }
      if (prop === "$disconnect") {
        return async () => {
        };
      }
      throw new Error(`PrismaClient unavailable (DATABASE_URL missing or engine init failed)`);
    }
    const val = client[prop];
    if (typeof val === "function") {
      return val.bind(client);
    }
    return val;
  }
});

// src/server/schemaInit.ts
import pg from "pg";
var REQUIRED_TABLES = [
  "meals",
  "bookings",
  "booking_items",
  "payments",
  "factory_orders",
  "factory_payments",
  "audit_logs",
  "admin_users"
];
var TABLE_DDL_QUERIES = {
  meals: `
    CREATE TABLE IF NOT EXISTS "meals" (
      "id" TEXT PRIMARY KEY,
      "code" TEXT UNIQUE NOT NULL,
      "name" TEXT NOT NULL,
      "category" TEXT NOT NULL,
      "ingredients" TEXT NOT NULL,
      "distributorPrice" DOUBLE PRECISION NOT NULL,
      "factoryPrice" DOUBLE PRECISION NOT NULL,
      "hasJuice" BOOLEAN NOT NULL DEFAULT true,
      "isActive" BOOLEAN NOT NULL DEFAULT true,
      "image" TEXT,
      "version" INTEGER NOT NULL DEFAULT 1,
      "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
  `,
  bookings: `
    CREATE TABLE IF NOT EXISTS "bookings" (
      "id" TEXT PRIMARY KEY,
      "bookingCode" TEXT UNIQUE NOT NULL,
      "securityCode" TEXT NOT NULL,
      "customerName" TEXT NOT NULL,
      "customerPhone" TEXT NOT NULL,
      "customerWhatsapp" TEXT,
      "preferredContact" TEXT NOT NULL DEFAULT 'whatsapp',
      "eventName" TEXT NOT NULL,
      "eventDate" TEXT NOT NULL,
      "deliveryTime" TEXT NOT NULL,
      "deliveryGovernorate" TEXT NOT NULL,
      "deliveryAddress" TEXT NOT NULL,
      "notes" TEXT,
      "totalMealsCount" INTEGER NOT NULL,
      "totalDistributorPrice" DOUBLE PRECISION NOT NULL,
      "totalFactoryPrice" DOUBLE PRECISION,
      "profitMargin" DOUBLE PRECISION,
      "paidAmount" DOUBLE PRECISION NOT NULL DEFAULT 0,
      "remainingAmount" DOUBLE PRECISION NOT NULL,
      "status" TEXT NOT NULL DEFAULT 'INITIAL',
      "statusNotes" TEXT,
      "isTest" BOOLEAN NOT NULL DEFAULT false,
      "version" INTEGER NOT NULL DEFAULT 1,
      "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
  `,
  booking_items: `
    CREATE TABLE IF NOT EXISTS "booking_items" (
      "id" TEXT PRIMARY KEY,
      "bookingId" TEXT NOT NULL REFERENCES "bookings"("id") ON DELETE CASCADE,
      "mealId" TEXT,
      "mealCode" TEXT NOT NULL,
      "mealName" TEXT NOT NULL,
      "category" TEXT NOT NULL,
      "ingredients" TEXT NOT NULL,
      "quantity" INTEGER NOT NULL,
      "drinkOption" TEXT NOT NULL DEFAULT 'standard',
      "orientalSweetOption" TEXT DEFAULT 'none',
      "baseDistributorPrice" DOUBLE PRECISION NOT NULL,
      "unitDistributorPrice" DOUBLE PRECISION NOT NULL,
      "totalDistributorPrice" DOUBLE PRECISION NOT NULL,
      "baseFactoryPrice" DOUBLE PRECISION,
      "unitFactoryPrice" DOUBLE PRECISION,
      "totalFactoryPrice" DOUBLE PRECISION,
      "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
  `,
  payments: `
    CREATE TABLE IF NOT EXISTS "payments" (
      "id" TEXT PRIMARY KEY,
      "bookingId" TEXT NOT NULL REFERENCES "bookings"("id") ON DELETE CASCADE,
      "amount" DOUBLE PRECISION NOT NULL,
      "method" TEXT NOT NULL,
      "date" TEXT NOT NULL,
      "notes" TEXT,
      "receiptNumber" TEXT,
      "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
  `,
  factory_orders: `
    CREATE TABLE IF NOT EXISTS "factory_orders" (
      "id" TEXT PRIMARY KEY,
      "orderNumber" TEXT UNIQUE NOT NULL,
      "bookingId" TEXT NOT NULL REFERENCES "bookings"("id") ON DELETE CASCADE,
      "bookingCode" TEXT NOT NULL,
      "version" INTEGER NOT NULL DEFAULT 1,
      "status" TEXT NOT NULL DEFAULT 'PENDING',
      "eventDate" TEXT NOT NULL,
      "deliveryTime" TEXT NOT NULL,
      "deliveryLocation" TEXT NOT NULL,
      "itemsJson" TEXT NOT NULL,
      "packagingNotes" TEXT,
      "factoryCostTotal" DOUBLE PRECISION DEFAULT 0,
      "paidAmount" DOUBLE PRECISION DEFAULT 0,
      "remainingAmount" DOUBLE PRECISION DEFAULT 0,
      "paymentStatus" TEXT DEFAULT 'UNPAID',
      "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
  `,
  factory_payments: `
    CREATE TABLE IF NOT EXISTS "factory_payments" (
      "id" TEXT PRIMARY KEY,
      "factoryOrderId" TEXT NOT NULL REFERENCES "factory_orders"("id") ON DELETE CASCADE,
      "factoryOrderNumber" TEXT NOT NULL,
      "bookingId" TEXT NOT NULL,
      "bookingCode" TEXT NOT NULL,
      "amount" DOUBLE PRECISION NOT NULL,
      "method" TEXT NOT NULL,
      "paymentType" TEXT NOT NULL DEFAULT 'GENERAL',
      "date" TEXT NOT NULL,
      "notes" TEXT,
      "receiptNumber" TEXT,
      "recordedBy" TEXT NOT NULL DEFAULT '\u0627\u0644\u0625\u062F\u0627\u0631\u0629',
      "status" TEXT NOT NULL DEFAULT 'VALID',
      "cancelledBy" TEXT,
      "cancelledAt" TIMESTAMP(3),
      "cancelReason" TEXT,
      "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
  `,
  audit_logs: `
    CREATE TABLE IF NOT EXISTS "audit_logs" (
      "id" TEXT PRIMARY KEY,
      "bookingId" TEXT REFERENCES "bookings"("id") ON DELETE SET NULL,
      "bookingCode" TEXT NOT NULL,
      "action" TEXT NOT NULL,
      "performedBy" TEXT NOT NULL,
      "details" TEXT NOT NULL,
      "timestamp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
  `,
  admin_users: `
    CREATE TABLE IF NOT EXISTS "admin_users" (
      "id" TEXT PRIMARY KEY,
      "username" TEXT UNIQUE NOT NULL,
      "email" TEXT UNIQUE NOT NULL,
      "name" TEXT NOT NULL,
      "passwordHash" TEXT NOT NULL,
      "role" TEXT NOT NULL DEFAULT 'admin',
      "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
  `
};
var SCHEMA_COLUMN_MIGRATIONS = [
  // 1. booking_items: Oriental sweet option and prices (critical for CLB-2026-5131 & all bookings)
  `ALTER TABLE "booking_items" ADD COLUMN IF NOT EXISTS "orientalSweetOption" TEXT DEFAULT 'none';`,
  `UPDATE "booking_items" SET "orientalSweetOption" = 'none' WHERE "orientalSweetOption" IS NULL;`,
  `ALTER TABLE "booking_items" ADD COLUMN IF NOT EXISTS "drinkOption" TEXT DEFAULT 'standard';`,
  'ALTER TABLE "booking_items" ADD COLUMN IF NOT EXISTS "mealId" TEXT;',
  'ALTER TABLE "booking_items" ADD COLUMN IF NOT EXISTS "baseFactoryPrice" DOUBLE PRECISION;',
  'ALTER TABLE "booking_items" ADD COLUMN IF NOT EXISTS "unitFactoryPrice" DOUBLE PRECISION;',
  'ALTER TABLE "booking_items" ADD COLUMN IF NOT EXISTS "totalFactoryPrice" DOUBLE PRECISION;',
  // 2. bookings columns
  'ALTER TABLE "bookings" ADD COLUMN IF NOT EXISTS "isTest" BOOLEAN NOT NULL DEFAULT false;',
  'ALTER TABLE "bookings" ADD COLUMN IF NOT EXISTS "customerWhatsapp" TEXT;',
  `ALTER TABLE "bookings" ADD COLUMN IF NOT EXISTS "preferredContact" TEXT NOT NULL DEFAULT 'whatsapp';`,
  'ALTER TABLE "bookings" ADD COLUMN IF NOT EXISTS "statusNotes" TEXT;',
  'ALTER TABLE "bookings" ADD COLUMN IF NOT EXISTS "totalFactoryPrice" DOUBLE PRECISION;',
  'ALTER TABLE "bookings" ADD COLUMN IF NOT EXISTS "profitMargin" DOUBLE PRECISION;',
  // 3. payments columns
  'ALTER TABLE "payments" ADD COLUMN IF NOT EXISTS "notes" TEXT;',
  'ALTER TABLE "payments" ADD COLUMN IF NOT EXISTS "receiptNumber" TEXT;',
  // 4. factory_orders columns
  'ALTER TABLE "factory_orders" ADD COLUMN IF NOT EXISTS "packagingNotes" TEXT;',
  'ALTER TABLE "factory_orders" ADD COLUMN IF NOT EXISTS "factoryCostTotal" DOUBLE PRECISION DEFAULT 0;',
  'ALTER TABLE "factory_orders" ADD COLUMN IF NOT EXISTS "paidAmount" DOUBLE PRECISION DEFAULT 0;',
  'ALTER TABLE "factory_orders" ADD COLUMN IF NOT EXISTS "remainingAmount" DOUBLE PRECISION DEFAULT 0;',
  `ALTER TABLE "factory_orders" ADD COLUMN IF NOT EXISTS "paymentStatus" TEXT DEFAULT 'UNPAID';`,
  // 5. factory_payments columns
  `ALTER TABLE "factory_payments" ADD COLUMN IF NOT EXISTS "paymentType" TEXT NOT NULL DEFAULT 'GENERAL';`,
  `UPDATE "factory_payments" SET "paymentType" = 'GENERAL' WHERE "paymentType" IS NULL;`,
  'ALTER TABLE "factory_payments" ADD COLUMN IF NOT EXISTS "notes" TEXT;',
  'ALTER TABLE "factory_payments" ADD COLUMN IF NOT EXISTS "receiptNumber" TEXT;',
  `ALTER TABLE "factory_payments" ADD COLUMN IF NOT EXISTS "recordedBy" TEXT DEFAULT '\u0627\u0644\u0625\u062F\u0627\u0631\u0629';`,
  `ALTER TABLE "factory_payments" ADD COLUMN IF NOT EXISTS "status" TEXT DEFAULT 'VALID';`,
  'ALTER TABLE "factory_payments" ADD COLUMN IF NOT EXISTS "cancelledBy" TEXT;',
  'ALTER TABLE "factory_payments" ADD COLUMN IF NOT EXISTS "cancelledAt" TIMESTAMP(3);',
  'ALTER TABLE "factory_payments" ADD COLUMN IF NOT EXISTS "cancelReason" TEXT;',
  // 6. meals columns
  'ALTER TABLE "meals" ADD COLUMN IF NOT EXISTS "hasJuice" BOOLEAN NOT NULL DEFAULT true;',
  'ALTER TABLE "meals" ADD COLUMN IF NOT EXISTS "isActive" BOOLEAN NOT NULL DEFAULT true;',
  'ALTER TABLE "meals" ADD COLUMN IF NOT EXISTS "image" TEXT;',
  'ALTER TABLE "meals" ADD COLUMN IF NOT EXISTS "version" INTEGER NOT NULL DEFAULT 1;'
];
async function checkTablesStatus(client) {
  try {
    const rawTables = await client.$queryRaw`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public'
    `;
    const existing = rawTables.map((t) => t.table_name);
    const existingRequired = REQUIRED_TABLES.filter((t) => existing.includes(t));
    const missing = REQUIRED_TABLES.filter((t) => !existing.includes(t));
    return {
      allReady: missing.length === 0,
      existingTables: existingRequired,
      missingTables: missing
    };
  } catch (err) {
    logServerError(err, "SchemaInit.CheckTables");
    return {
      allReady: false,
      existingTables: [],
      missingTables: REQUIRED_TABLES
    };
  }
}
async function ensureSchemaReady(client) {
  const status = await checkTablesStatus(client);
  const created = [];
  const errors = [];
  if (!status.allReady) {
    for (const tableName of status.missingTables) {
      const ddl = TABLE_DDL_QUERIES[tableName];
      if (ddl) {
        try {
          await client.$executeRawUnsafe(ddl);
          created.push(tableName);
        } catch (err) {
          logServerError(err, `SchemaInit.Prisma.${tableName}`);
          errors.push(`Prisma ${tableName}: ${err?.message?.slice(0, 100)}`);
        }
      }
    }
    const midCheck = await checkTablesStatus(client);
    if (!midCheck.allReady && process.env.DATABASE_URL) {
      const rawUrl = process.env.DATABASE_URL;
      const formattedUrl = formatDatabaseUrl(rawUrl);
      const pgUrl = new URL(formattedUrl);
      pgUrl.searchParams.delete("sslmode");
      const pgClient = new pg.Client({
        connectionString: pgUrl.toString(),
        connectionTimeoutMillis: 7e3,
        ssl: {
          rejectUnauthorized: true,
          ca: SUPABASE_ROOT_CA,
          servername: pgUrl.hostname
        }
      });
      try {
        await pgClient.connect();
        for (const tableName of midCheck.missingTables) {
          const ddl = TABLE_DDL_QUERIES[tableName];
          if (ddl) {
            try {
              await pgClient.query(ddl);
              if (!created.includes(tableName)) {
                created.push(tableName);
              }
            } catch (pgErr) {
              logServerError(pgErr, `SchemaInit.pgClient.${tableName}`);
              errors.push(`pg ${tableName}: ${pgErr?.message?.slice(0, 100)}`);
            }
          }
        }
      } catch (connErr) {
        errors.push(`pg connection: ${connErr?.message?.slice(0, 100)}`);
      } finally {
        try {
          await pgClient.end();
        } catch {
        }
      }
    }
  }
  let columnsEnsured = true;
  for (const alterQuery of SCHEMA_COLUMN_MIGRATIONS) {
    try {
      await client.$executeRawUnsafe(alterQuery);
    } catch (colErr) {
      logServerError(colErr, "SchemaInit.ColumnMigration");
      columnsEnsured = false;
      errors.push(`Column migration: ${colErr?.message?.slice(0, 100)}`);
    }
  }
  try {
    const mealCount = await client.meal.count();
    if (mealCount === 0) {
      for (const m of INITIAL_MEALS) {
        await client.meal.create({
          data: {
            id: `meal-${m.code}`,
            code: m.code,
            name: m.name,
            category: m.category,
            ingredients: m.ingredients,
            distributorPrice: m.distributorPrice,
            factoryPrice: m.factoryPrice ?? 0,
            hasJuice: m.hasJuice ?? true,
            isActive: m.isActive ?? true,
            image: m.image
          }
        }).catch(() => {
        });
      }
    }
  } catch {
  }
  const postCheck = await checkTablesStatus(client);
  let rlsEnforced = false;
  if (postCheck.allReady) {
    try {
      await ensureRlsSecurity(client);
      rlsEnforced = true;
    } catch (rlsErr) {
      logServerError(rlsErr, "SchemaInit.RLS");
      errors.push(`RLS init error: ${rlsErr?.message?.slice(0, 100)}`);
    }
  }
  return {
    success: postCheck.allReady,
    created,
    tablesFound: postCheck.existingTables,
    columnsEnsured,
    rlsEnforced,
    errors
  };
}
var columnsMigrationRun = false;
async function ensureColumnsReady(client) {
  if (columnsMigrationRun) return { applied: 0, errors: [] };
  let applied = 0;
  const errors = [];
  for (const tableName of ["factory_orders", "factory_payments"]) {
    const ddl = TABLE_DDL_QUERIES[tableName];
    if (ddl) {
      try {
        await client.$executeRawUnsafe(ddl);
      } catch (tblErr) {
        errors.push(tblErr?.message || `Table ${tableName} check error`);
      }
    }
  }
  for (const alterQuery of SCHEMA_COLUMN_MIGRATIONS) {
    try {
      await client.$executeRawUnsafe(alterQuery);
      applied++;
    } catch (colErr) {
      errors.push(colErr?.message || "Error");
    }
  }
  if (errors.length === 0) {
    columnsMigrationRun = true;
  }
  return { applied, errors };
}
var SUPABASE_RLS_QUERIES = [
  // 1. Roles verification for standard pg environments
  `DO $$
  BEGIN
    IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'anon') THEN
      CREATE ROLE anon NOLOGIN;
    END IF;
    IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'authenticated') THEN
      CREATE ROLE authenticated NOLOGIN;
    END IF;
  END $$;`,
  // 2. Enable RLS on all 8 tables
  "ALTER TABLE IF EXISTS public.meals ENABLE ROW LEVEL SECURITY;",
  "ALTER TABLE IF EXISTS public.bookings ENABLE ROW LEVEL SECURITY;",
  "ALTER TABLE IF EXISTS public.booking_items ENABLE ROW LEVEL SECURITY;",
  "ALTER TABLE IF EXISTS public.payments ENABLE ROW LEVEL SECURITY;",
  "ALTER TABLE IF EXISTS public.factory_orders ENABLE ROW LEVEL SECURITY;",
  "ALTER TABLE IF EXISTS public.factory_payments ENABLE ROW LEVEL SECURITY;",
  "ALTER TABLE IF EXISTS public.admin_users ENABLE ROW LEVEL SECURITY;",
  "ALTER TABLE IF EXISTS public.audit_logs ENABLE ROW LEVEL SECURITY;",
  // 3. Revoke direct access from anon and authenticated
  "REVOKE ALL ON TABLE public.bookings FROM anon, authenticated;",
  "REVOKE ALL ON TABLE public.booking_items FROM anon, authenticated;",
  "REVOKE ALL ON TABLE public.payments FROM anon, authenticated;",
  "REVOKE ALL ON TABLE public.factory_orders FROM anon, authenticated;",
  "REVOKE ALL ON TABLE public.factory_payments FROM anon, authenticated;",
  "REVOKE ALL ON TABLE public.admin_users FROM anon, authenticated;",
  "REVOKE ALL ON TABLE public.audit_logs FROM anon, authenticated;",
  // 4. Meals: Read-only SELECT for active meals
  "REVOKE ALL ON TABLE public.meals FROM anon, authenticated;",
  "GRANT SELECT ON TABLE public.meals TO anon, authenticated;",
  // 5. Clean and set policies
  'DROP POLICY IF EXISTS "meals_public_select_active" ON public.meals;',
  'DROP POLICY IF EXISTS "bookings_deny_direct_anon_authenticated" ON public.bookings;',
  'DROP POLICY IF EXISTS "booking_items_deny_direct_anon_authenticated" ON public.booking_items;',
  'DROP POLICY IF EXISTS "payments_deny_direct_anon_authenticated" ON public.payments;',
  'DROP POLICY IF EXISTS "factory_orders_deny_direct_anon_authenticated" ON public.factory_orders;',
  'DROP POLICY IF EXISTS "factory_payments_deny_direct_anon_authenticated" ON public.factory_payments;',
  'DROP POLICY IF EXISTS "admin_users_deny_direct_anon_authenticated" ON public.admin_users;',
  'DROP POLICY IF EXISTS "audit_logs_deny_direct_anon_authenticated" ON public.audit_logs;',
  'CREATE POLICY "meals_public_select_active" ON public.meals FOR SELECT TO anon, authenticated USING ("isActive" = true);',
  'CREATE POLICY "bookings_deny_direct_anon_authenticated" ON public.bookings FOR ALL TO anon, authenticated USING (false) WITH CHECK (false);',
  'CREATE POLICY "booking_items_deny_direct_anon_authenticated" ON public.booking_items FOR ALL TO anon, authenticated USING (false) WITH CHECK (false);',
  'CREATE POLICY "payments_deny_direct_anon_authenticated" ON public.payments FOR ALL TO anon, authenticated USING (false) WITH CHECK (false);',
  'CREATE POLICY "factory_orders_deny_direct_anon_authenticated" ON public.factory_orders FOR ALL TO anon, authenticated USING (false) WITH CHECK (false);',
  'CREATE POLICY "factory_payments_deny_direct_anon_authenticated" ON public.factory_payments FOR ALL TO anon, authenticated USING (false) WITH CHECK (false);',
  'CREATE POLICY "admin_users_deny_direct_anon_authenticated" ON public.admin_users FOR ALL TO anon, authenticated USING (false) WITH CHECK (false);',
  'CREATE POLICY "audit_logs_deny_direct_anon_authenticated" ON public.audit_logs FOR ALL TO anon, authenticated USING (false) WITH CHECK (false);',
  "ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON TABLES FROM anon, authenticated;"
];
async function ensureRlsSecurity(client) {
  let appliedCount = 0;
  const errors = [];
  for (const query of SUPABASE_RLS_QUERIES) {
    try {
      await client.$executeRawUnsafe(query);
      appliedCount++;
    } catch (err) {
      errors.push(err?.message?.slice(0, 100) || "Unknown error");
    }
  }
  return {
    success: errors.length === 0,
    appliedCount,
    errors
  };
}
async function getRlsStatusReport(client) {
  try {
    const rawRls = await client.$queryRaw`
      SELECT tablename, rowsecurity
      FROM pg_tables
      WHERE schemaname = 'public'
    `;
    const rawPolicies = await client.$queryRaw`
      SELECT tablename, policyname
      FROM pg_policies
      WHERE schemaname = 'public'
    `;
    const tables = {};
    let securedCount = 0;
    for (const tableName of REQUIRED_TABLES) {
      const match = rawRls.find((t) => t.tablename === tableName);
      const isRls = match ? Boolean(match.rowsecurity) : false;
      const policies = rawPolicies.filter((p) => p.tablename === tableName).map((p) => p.policyname);
      tables[tableName] = {
        tableName,
        rlsEnabled: isRls,
        policiesCount: policies.length,
        policies
      };
      if (isRls) {
        securedCount++;
      }
    }
    return {
      allSecured: securedCount === REQUIRED_TABLES.length,
      totalTables: REQUIRED_TABLES.length,
      securedTablesCount: securedCount,
      tables
    };
  } catch (err) {
    logServerError(err, "GetRlsStatusReport");
    return {
      allSecured: false,
      totalTables: REQUIRED_TABLES.length,
      securedTablesCount: 0,
      tables: {}
    };
  }
}

// src/server/db.ts
var FACTORY_PEPSI_ACCOUNTING = {
  juiceCostDeduction: 5,
  packageCostDeduction: 1,
  totalJuiceDeduction: 6,
  pepsiCostAddition: 12,
  netAdjustment: 6
};
var VALID_FACTORY_PAYMENT_TYPES = ["DEPOSIT", "INSTALLMENT", "FINAL_SETTLEMENT", "GENERAL"];
var VALID_FACTORY_PAYMENT_METHODS = ["instapay", "bank_transfer", "cash", "vodafone_cash", "other"];
function normalizeFactoryPaymentType(val) {
  const upper = (val || "").trim().toUpperCase();
  return VALID_FACTORY_PAYMENT_TYPES.includes(upper) ? upper : "GENERAL";
}
function normalizeFactoryPaymentMethod(val) {
  const clean = (val || "").trim().toLowerCase();
  return VALID_FACTORY_PAYMENT_METHODS.includes(clean) ? clean : "cash";
}
function calculateFactoryPaymentStatus(paidAmount, costTotal) {
  const paid = Math.round((paidAmount || 0) * 100) / 100;
  const cost = Math.round((costTotal || 0) * 100) / 100;
  if (paid <= 0) return "UNPAID";
  if (paid < cost) return "PARTIALLY_PAID";
  if (paid === cost) return "FULLY_PAID";
  return "OVERPAID";
}
function formatFactoryPaymentTypeLabel(paymentType) {
  switch (normalizeFactoryPaymentType(paymentType)) {
    case "DEPOSIT":
      return "\u0639\u0631\u0628\u0648\u0646 \u062A\u0634\u063A\u064A\u0644";
    case "INSTALLMENT":
      return "\u062F\u0641\u0639\u0629 \u0645\u0627\u0644\u064A\u0629";
    case "FINAL_SETTLEMENT":
      return "\u062A\u0633\u0648\u064A\u0629 \u062E\u062A\u0627\u0645\u064A\u0629";
    default:
      return "\u062F\u0641\u0639\u0629 \u0644\u0644\u0645\u0635\u0646\u0639";
  }
}
function formatFactoryPaymentMethodLabel(method) {
  switch ((method || "").toLowerCase()) {
    case "instapay":
      return "\u0625\u0646\u0633\u062A\u0627\u0628\u0627\u064A";
    case "bank_transfer":
      return "\u062A\u062D\u0648\u064A\u0644 \u0628\u0646\u0643\u064A";
    case "cash":
      return "\u0646\u0642\u062F\u064A";
    case "vodafone_cash":
      return "\u0641\u0648\u062F\u0627\u0641\u0648\u0646 \u0643\u0627\u0634";
    default:
      return "\u0623\u062E\u0631\u0649";
  }
}
function mapFactoryPaymentRecord(p) {
  return {
    id: p.id,
    factoryOrderId: p.factoryOrderId,
    factoryOrderNumber: p.factoryOrderNumber,
    bookingId: p.bookingId,
    bookingCode: p.bookingCode,
    amount: Number(p.amount) || 0,
    method: p.method || "cash",
    paymentType: normalizeFactoryPaymentType(p.paymentType),
    date: p.date,
    notes: p.notes || void 0,
    receiptNumber: p.receiptNumber || void 0,
    recordedBy: p.recordedBy || "\u0627\u0644\u0625\u062F\u0627\u0631\u0629",
    status: p.status || "VALID",
    cancelledBy: p.cancelledBy || void 0,
    cancelledAt: p.cancelledAt instanceof Date ? p.cancelledAt.toISOString() : p.cancelledAt || void 0,
    cancelReason: p.cancelReason || void 0,
    createdAt: p.createdAt instanceof Date ? p.createdAt.toISOString() : p.createdAt || (/* @__PURE__ */ new Date()).toISOString(),
    updatedAt: p.updatedAt instanceof Date ? p.updatedAt.toISOString() : p.updatedAt || void 0
  };
}
function hydrateFactoryOrderFinancials(fo, rawPayments) {
  let parsedItems = Array.isArray(fo.items) ? fo.items : [];
  if (!Array.isArray(fo.items) && typeof fo.itemsJson === "string") {
    try {
      parsedItems = JSON.parse(fo.itemsJson);
    } catch {
    }
  }
  const itemsTotal = parsedItems.reduce((acc, item) => acc + (Number(item.totalFactoryPrice) || 0), 0);
  const costTotal = fo.factoryCostTotal !== void 0 && fo.factoryCostTotal !== null && Number(fo.factoryCostTotal) > 0 ? Number(fo.factoryCostTotal) : itemsTotal;
  const sourcePayments = rawPayments !== void 0 ? rawPayments : Array.isArray(fo.payments) ? fo.payments : [];
  const paymentsList = sourcePayments.map(mapFactoryPaymentRecord);
  const validPayments = paymentsList.filter((p) => p.status === "VALID");
  const paidAmount = validPayments.reduce((sum, p) => sum + p.amount, 0);
  const remainingAmount = costTotal - paidAmount;
  const paymentStatus = calculateFactoryPaymentStatus(paidAmount, costTotal);
  return {
    id: fo.id,
    orderNumber: fo.orderNumber,
    bookingId: fo.bookingId,
    bookingCode: fo.bookingCode,
    version: fo.version || 1,
    status: fo.status,
    eventDate: fo.eventDate,
    deliveryTime: fo.deliveryTime,
    deliveryLocation: fo.deliveryLocation,
    factoryCostTotal: costTotal,
    paidToFactoryAmount: paidAmount,
    remainingToFactoryAmount: remainingAmount,
    paymentStatus,
    payments: paymentsList,
    items: parsedItems,
    packagingNotes: fo.packagingNotes || "",
    sentBy: fo.sentBy || void 0,
    sentAt: fo.sentAt || void 0,
    createdAt: fo.createdAt instanceof Date ? fo.createdAt.toISOString() : fo.createdAt || (/* @__PURE__ */ new Date()).toISOString(),
    updatedAt: fo.updatedAt instanceof Date ? fo.updatedAt.toISOString() : fo.updatedAt || (/* @__PURE__ */ new Date()).toISOString()
  };
}
var IS_SERVERLESS = Boolean(
  process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME || process.env.LAMBDA_TASK_ROOT
);
var DATA_DIR = process.env.CELEBRE_TEST_DB_DIR ? path2.resolve(process.env.CELEBRE_TEST_DB_DIR) : IS_SERVERLESS ? path2.resolve("/tmp", "celebre-data") : path2.resolve(process.cwd(), "data");
var DB_FILE = path2.resolve(DATA_DIR, "db.json");
function resolveBookingSource(booking) {
  if (booking?.source === "Facebook Messenger") return "Facebook Messenger";
  if (booking?.source === "\u0627\u0644\u0645\u0648\u0642\u0639 \u0627\u0644\u0625\u0644\u0643\u062A\u0631\u0648\u0646\u064A") return "\u0627\u0644\u0645\u0648\u0642\u0639 \u0627\u0644\u0625\u0644\u0643\u062A\u0631\u0648\u0646\u064A";
  return "\u063A\u064A\u0631 \u0645\u062D\u062F\u062F";
}
function isMissingBookingSourceOrIdempotencyColumnError(err) {
  const code = String(err?.code || "");
  const msg = String(err?.message || "");
  const columnMeta = String(err?.meta?.column || "");
  const hasColumnName = msg.includes("bookings.source") || msg.includes("bookings.idempotencyKey") || msg.includes('"source"') || msg.includes('"idempotencyKey"') || columnMeta.includes("source") || columnMeta.includes("idempotencyKey");
  return code === "P2022" && (hasColumnName || columnMeta === "" || msg.includes("column")) || hasColumnName;
}
var LEGACY_BOOKING_SELECT = {
  id: true,
  bookingCode: true,
  securityCode: true,
  customerName: true,
  customerPhone: true,
  customerWhatsapp: true,
  preferredContact: true,
  eventName: true,
  eventDate: true,
  deliveryTime: true,
  deliveryGovernorate: true,
  deliveryAddress: true,
  notes: true,
  totalMealsCount: true,
  totalDistributorPrice: true,
  totalFactoryPrice: true,
  profitMargin: true,
  paidAmount: true,
  remainingAmount: true,
  status: true,
  statusNotes: true,
  isTest: true,
  version: true,
  createdAt: true,
  updatedAt: true
};
function isSchemaMismatchError(err) {
  const msg = String(err?.message || "");
  const code = String(err?.code || "");
  return code === "P2021" || code === "P2022" || msg.includes("paymentType") || msg.includes("factory_payments") || msg.includes("factory_orders") || msg.includes("booking_items.") || msg.includes("does not exist");
}
var isPrismaConnected = false;
var databaseUrl = process.env.DATABASE_URL;
var CATALOG_2026_MARKER_ID = "sys-catalog-rebuild-2026-v2";
var catalog2026Migrated = false;
var catalog2026Promise = null;
try {
  if (!fs2.existsSync(DATA_DIR)) {
    fs2.mkdirSync(DATA_DIR, { recursive: true });
  }
} catch (err) {
  console.warn("[DB] Non-writable filesystem detected, fallback storage will use RAM:", err?.message);
}
function getInitialData() {
  const seededMeals = INITIAL_MEALS.map((m, idx) => ({
    ...m,
    id: `meal-${idx + 1}`,
    version: 1,
    updatedAt: (/* @__PURE__ */ new Date()).toISOString()
  }));
  const defaultPassword = process.env.ADMIN_PASSWORD || "Celebre@2026";
  const salt = bcrypt.genSaltSync(10);
  const passwordHash = bcrypt.hashSync(defaultPassword, salt);
  return {
    meals: seededMeals,
    bookings: [],
    payments: [],
    factoryOrders: [],
    factoryPayments: [],
    auditLogs: [],
    adminUsers: [
      {
        id: "admin-1",
        username: "admin",
        email: "management@celebre-eg.com",
        role: "super_admin",
        name: "\u0625\u062F\u0627\u0631\u0629 \u0633\u064A\u0644\u064A\u0628\u0631\u064A",
        passwordHash
      },
      {
        id: "factory-1",
        username: "factory",
        email: "factory@celebre-eg.com",
        role: "factory",
        name: "\u0645\u0633\u0624\u0648\u0644 \u062A\u0634\u063A\u064A\u0644 \u0627\u0644\u0645\u0635\u0646\u0639",
        passwordHash: bcrypt.hashSync("Factory@2026", 10)
      }
    ],
    factoryOrderCounter: 100
  };
}
function loadLocalDB() {
  try {
    const seedFile = path2.resolve(process.cwd(), "data", "db.json");
    if (!fs2.existsSync(DB_FILE)) {
      let initial;
      if (!process.env.CELEBRE_TEST_DB_DIR && fs2.existsSync(seedFile)) {
        try {
          initial = JSON.parse(fs2.readFileSync(seedFile, "utf8"));
          if (!initial.factoryPayments) initial.factoryPayments = [];
        } catch {
          initial = getInitialData();
        }
      } else {
        initial = getInitialData();
      }
      try {
        fs2.writeFileSync(DB_FILE, JSON.stringify(initial, null, 2), "utf8");
      } catch (writeErr) {
      }
      return initial;
    }
    const raw = fs2.readFileSync(DB_FILE, "utf8");
    const parsed = JSON.parse(raw);
    if (!parsed.factoryPayments) parsed.factoryPayments = [];
    if (!parsed.meals || parsed.meals.filter((m) => m.isActive).length === 0) {
      const initial = getInitialData();
      parsed.meals = initial.meals;
      try {
        saveLocalDB(parsed);
      } catch {
      }
    }
    return parsed;
  } catch (err) {
    const initial = getInitialData();
    return initial;
  }
}
function saveLocalDB(data) {
  try {
    fs2.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), "utf8");
  } catch (err) {
  }
}
var memoryDB = loadLocalDB();
function generateBookingCode() {
  const randomDigits = Math.floor(1e3 + Math.random() * 9e3);
  return `CLB-2026-${randomDigits}`;
}
function generateSecurityCode() {
  return Math.floor(1e3 + Math.random() * 9e3).toString();
}
function normalizeBookingCode(str) {
  return (str || "").trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
}
function normalizePhone(phone) {
  return (phone || "").replace(/\D/g, "").replace(/^20/, "");
}
var PROTECTED_BOOKINGS = {
  codes: Object.freeze(["CLB-2026-5131"]),
  phones: Object.freeze(["01158855911", "201158855911"]),
  names: Object.freeze(["\u0623\u062D\u0645\u062F \u0639\u0635\u0627\u0645 \u0627\u0644\u062F\u064A\u0646 \u062D\u0633\u064A\u0646"]),
  primaryIds: Object.freeze(["bk-1793362871199-5131"])
};
function isStrictlyProtectedBooking(booking) {
  if (!booking) return false;
  const code = (booking.bookingCode || "").trim().toUpperCase();
  const phone = normalizePhone(booking.customerPhone || "");
  const name = (booking.customerName || "").trim();
  const id = (booking.id || "").trim();
  if (PROTECTED_BOOKINGS.codes.includes(code)) return true;
  if (PROTECTED_BOOKINGS.primaryIds.includes(id)) return true;
  for (const p of PROTECTED_BOOKINGS.phones) {
    if (phone && normalizePhone(p) === phone) return true;
  }
  if (name.includes("\u0623\u062D\u0645\u062F \u0639\u0635\u0627\u0645 \u0627\u0644\u062F\u064A\u0646")) return true;
  return false;
}
function classifyBookingRecord(b) {
  if (isStrictlyProtectedBooking(b)) return "PROTECTED_REAL";
  const testNamePatterns = ["\u062A\u062C\u0631\u0628", "\u0641\u062D\u0635", "\u0627\u062E\u062A\u0628\u0627\u0631", "\u062A\u0633\u062A", "test", "\u0634\u0631\u0643\u0629 \u0627\u0644\u0646\u0648\u0631 \u0644\u0644\u0645\u0624\u062A\u0645\u0631\u0627\u062A"];
  const testPhonePatterns = [
    "01033334444",
    "01022223333",
    "01099887766",
    "01009988776",
    "01234567890",
    "01011223344",
    "01223344556",
    "01073746999",
    "01049462574",
    "01099864798",
    "01028338678",
    "01072714940",
    "01071088193",
    "01037906440"
  ];
  const name = (b.customerName || "").toLowerCase();
  const notes = (b.notes || "").toLowerCase();
  const phone = normalizePhone(b.customerPhone || "");
  const isExplicitTest = Boolean(b.isTest);
  const isNameTest = testNamePatterns.some((p) => name.includes(p.toLowerCase()));
  const isNotesTest = notes.includes("\u0641\u062D\u0635") || notes.includes("\u062A\u062C\u0631\u0628") || notes.includes("test");
  const isPhoneTest = testPhonePatterns.some((p) => phone === normalizePhone(p));
  if (isExplicitTest || isNameTest || isNotesTest || isPhoneTest) {
    return "CONFIRMED_TEST";
  }
  return "LEGACY_DEMO";
}
function isBookingCodeMatch(storedCode, queryCode) {
  if (!storedCode || !queryCode) return false;
  const sClean = storedCode.trim().toUpperCase();
  const qClean = queryCode.trim().toUpperCase();
  if (sClean === qClean) return true;
  const sNorm = normalizeBookingCode(storedCode);
  const qNorm = normalizeBookingCode(queryCode);
  if (sNorm === qNorm) return true;
  if (qNorm.length >= 4 && sNorm.endsWith(qNorm)) return true;
  return false;
}
function isVerificationMatch(storedPin, storedPhone, queryVerify) {
  if (!queryVerify || !queryVerify.trim()) {
    return true;
  }
  const cleanVerify = queryVerify.trim();
  if (storedPin && storedPin.trim() === cleanVerify) return true;
  const qDigits = cleanVerify.replace(/\D/g, "");
  const sPhoneDigits = normalizePhone(storedPhone);
  const qPhoneDigits = normalizePhone(cleanVerify);
  if (sPhoneDigits && qPhoneDigits && (sPhoneDigits === qPhoneDigits || sPhoneDigits.endsWith(qPhoneDigits) || qPhoneDigits.endsWith(sPhoneDigits))) {
    return true;
  }
  if (qDigits.length >= 4 && sPhoneDigits.endsWith(qDigits)) {
    return true;
  }
  return false;
}
var PUBLIC_TRACKING_ITEM_SELECT = {
  mealId: true,
  mealCode: true,
  mealName: true,
  category: true,
  ingredients: true,
  quantity: true,
  drinkOption: true,
  orientalSweetOption: true,
  baseDistributorPrice: true,
  unitDistributorPrice: true,
  totalDistributorPrice: true
};
var PUBLIC_TRACKING_ITEM_LEGACY_SELECT = {
  mealId: true,
  mealCode: true,
  mealName: true,
  category: true,
  ingredients: true,
  quantity: true,
  drinkOption: true,
  baseDistributorPrice: true,
  unitDistributorPrice: true,
  totalDistributorPrice: true
};
var PUBLIC_TRACKING_PAYMENT_SELECT = {
  id: true,
  bookingId: true,
  amount: true,
  method: true,
  date: true,
  createdAt: true
};
var PUBLIC_TRACKING_BOOKING_BASE_SELECT = {
  id: true,
  bookingCode: true,
  securityCode: true,
  customerName: true,
  customerPhone: true,
  customerWhatsapp: true,
  preferredContact: true,
  eventName: true,
  eventDate: true,
  deliveryTime: true,
  deliveryGovernorate: true,
  deliveryAddress: true,
  notes: true,
  totalMealsCount: true,
  totalDistributorPrice: true,
  paidAmount: true,
  remainingAmount: true,
  status: true,
  statusNotes: true,
  version: true,
  createdAt: true,
  updatedAt: true
};
function maskPhoneForPublicTracking(phone) {
  return (phone || "").replace(/(\d{3})\d+(\d{3})/, "$1*****$2");
}
function getOrientalSweetCustomerLabel(sweetOpt) {
  if (sweetOpt === "add_with_juice") return "\u0625\u0636\u0627\u0641\u0629 \u0642\u0637\u0639\u0629 \u0634\u0631\u0642\u064A \u0645\u0639 \u0627\u0644\u0639\u0635\u064A\u0631 (+20 \u062C)";
  if (sweetOpt === "replace_juice") return "\u0627\u0633\u062A\u0628\u062F\u0627\u0644 \u0627\u0644\u0639\u0635\u064A\u0631 \u0628\u0642\u0637\u0639\u0629 \u0634\u0631\u0642\u064A (+15 \u062C)";
  return void 0;
}
function buildPublicTrackedBooking(raw, payments, hasVerify) {
  const maskedPhone = maskPhoneForPublicTracking(raw.customerPhone || "");
  const rawWhatsapp = raw.customerWhatsapp || raw.customerPhone || "";
  const createdAtIso = raw.createdAt instanceof Date ? raw.createdAt.toISOString() : String(raw.createdAt || "");
  const updatedAtIso = raw.updatedAt instanceof Date ? raw.updatedAt.toISOString() : String(raw.updatedAt || "");
  return {
    id: raw.id,
    bookingCode: raw.bookingCode,
    securityCode: hasVerify ? raw.securityCode : "****",
    customerName: raw.customerName,
    customerPhone: hasVerify ? raw.customerPhone : maskedPhone,
    customerWhatsapp: hasVerify ? rawWhatsapp : maskPhoneForPublicTracking(rawWhatsapp),
    preferredContact: raw.preferredContact === "phone" ? "phone" : "whatsapp",
    eventName: raw.eventName,
    eventDate: raw.eventDate,
    deliveryTime: raw.deliveryTime,
    deliveryGovernorate: raw.deliveryGovernorate,
    deliveryAddress: raw.deliveryAddress,
    notes: raw.notes || "",
    totalMealsCount: raw.totalMealsCount,
    totalDistributorPrice: raw.totalDistributorPrice,
    paidAmount: raw.paidAmount,
    remainingAmount: raw.remainingAmount,
    status: raw.status || "INITIAL",
    statusNotes: raw.statusNotes || "",
    version: raw.version,
    createdAt: createdAtIso,
    updatedAt: updatedAtIso,
    items: (Array.isArray(raw.items) ? raw.items : []).map((it) => {
      const sweetOpt = it.orientalSweetOption === "add_with_juice" || it.orientalSweetOption === "replace_juice" ? it.orientalSweetOption : "none";
      const sweetLabel = it.orientalSweetLabel || getOrientalSweetCustomerLabel(sweetOpt);
      return {
        mealId: it.mealId || it.mealCode,
        mealCode: it.mealCode,
        mealName: it.mealName,
        category: it.category,
        ingredients: it.ingredients,
        quantity: it.quantity,
        drinkOption: it.drinkOption || "standard",
        orientalSweetOption: sweetOpt,
        ...sweetLabel ? { orientalSweetLabel: sweetLabel } : {},
        baseDistributorPrice: it.baseDistributorPrice,
        unitDistributorPrice: it.unitDistributorPrice,
        totalDistributorPrice: it.totalDistributorPrice
      };
    }),
    payments: (Array.isArray(payments) ? payments : []).map((p) => ({
      id: p.id,
      bookingId: p.bookingId,
      amount: p.amount,
      method: p.method,
      date: p.date,
      createdAt: p.createdAt instanceof Date ? p.createdAt.toISOString() : String(p.createdAt || "")
    })),
    factoryOrders: [],
    auditLogs: []
  };
}
var db = {
  isPostgres() {
    return isPrismaConnected || !!databaseUrl;
  },
  async ensureCatalog2026Migrated() {
    if (!databaseUrl || catalog2026Migrated) return;
    if (catalog2026Promise) {
      await catalog2026Promise;
      return;
    }
    catalog2026Promise = (async () => {
      try {
        const existingMarker = await prisma.auditLog.findUnique({
          where: { id: CATALOG_2026_MARKER_ID },
          select: { id: true }
        });
        if (existingMarker) {
          catalog2026Migrated = true;
          return;
        }
        const result = await prisma.$transaction(async (tx) => {
          await tx.auditLog.create({
            data: {
              id: CATALOG_2026_MARKER_ID,
              bookingCode: "SYSTEM",
              action: "CATALOG_REBUILD_2026_V2_APPLIED",
              performedBy: "auto-migration",
              details: `Atomic rebuild of meals table to ${INITIAL_MEALS.length} official 2026 offers (Sale-01 to Sale-20) with unique porcelain-plate images.`
            }
          });
          const deleted = await tx.meal.deleteMany({});
          const inserted = await tx.meal.createMany({
            data: INITIAL_MEALS.map((m) => ({
              id: `meal-2026-${m.code}`,
              code: m.code,
              name: m.name,
              category: m.category,
              ingredients: m.ingredients,
              distributorPrice: m.distributorPrice,
              factoryPrice: m.factoryPrice ?? 0,
              hasJuice: m.hasJuice,
              isActive: true,
              image: m.image ?? null,
              version: 1
            }))
          });
          const finalCount = await tx.meal.count();
          if (finalCount !== INITIAL_MEALS.length || inserted.count !== INITIAL_MEALS.length) {
            throw new Error(
              `Auto-migration meal count mismatch: finalCount=${finalCount}, inserted=${inserted.count}`
            );
          }
          return { deletedCount: deleted.count, insertedCount: inserted.count };
        });
        catalog2026Migrated = true;
        console.log(
          `[DB] Auto-migrated PostgreSQL meals catalog: deleted ${result.deletedCount} legacy meals, inserted ${result.insertedCount} official 2026 offers.`
        );
      } catch (err) {
        if (err?.code === "P2002") {
          catalog2026Migrated = true;
          return;
        }
        logServerError(err, "DB.EnsureCatalog2026Migrated");
        console.warn("[DB] Auto-migration deferred (will retry):", err?.message || err);
        catalog2026Promise = null;
      }
    })();
    await catalog2026Promise;
  },
  async getMeals(includeSecret = false) {
    if (databaseUrl) {
      try {
        await this.ensureCatalog2026Migrated();
        const dbMeals = await prisma.meal.findMany({
          orderBy: { code: "asc" }
        });
        if (dbMeals && dbMeals.length > 0) {
          return dbMeals.filter((m) => includeSecret || m.isActive !== false).map((m) => {
            const baseMeal = {
              id: m.id,
              code: m.code,
              name: m.name,
              category: m.category,
              ingredients: m.ingredients,
              distributorPrice: m.distributorPrice,
              hasJuice: m.hasJuice,
              isActive: m.isActive,
              image: m.image || void 0,
              version: m.version,
              updatedAt: m.updatedAt.toISOString()
            };
            if (includeSecret) {
              baseMeal.factoryPrice = m.factoryPrice;
            }
            return baseMeal;
          });
        }
      } catch (err) {
      }
    }
    memoryDB = loadLocalDB();
    return memoryDB.meals.filter((m) => includeSecret || m.isActive !== false).map((m) => {
      if (includeSecret) {
        return m;
      }
      const { factoryPrice, ...publicMeal } = m;
      return publicMeal;
    });
  },
  async getMealById(id) {
    memoryDB = loadLocalDB();
    return memoryDB.meals.find((m) => m.id === id || m.code === id);
  },
  async updateMeal(id, updates, performedBy = "\u0627\u0644\u0625\u062F\u0627\u0631\u0629") {
    memoryDB = loadLocalDB();
    const idx = memoryDB.meals.findIndex((m) => m.id === id || m.code === id);
    if (idx === -1) return null;
    const current = memoryDB.meals[idx];
    const updated = {
      ...current,
      ...updates,
      version: current.version + 1,
      updatedAt: (/* @__PURE__ */ new Date()).toISOString()
    };
    memoryDB.meals[idx] = updated;
    if (databaseUrl) {
      try {
        const client = getPrismaClient();
        if (client) {
          await client.meal.updateMany({
            where: {
              OR: [{ id }, { code: id }]
            },
            data: {
              name: updates.name !== void 0 ? updates.name : void 0,
              distributorPrice: updates.distributorPrice !== void 0 ? updates.distributorPrice : void 0,
              factoryPrice: updates.factoryPrice !== void 0 ? updates.factoryPrice : void 0,
              ingredients: updates.ingredients !== void 0 ? updates.ingredients : void 0,
              hasJuice: updates.hasJuice !== void 0 ? updates.hasJuice : void 0,
              isActive: updates.isActive !== void 0 ? updates.isActive : void 0,
              version: { increment: 1 },
              updatedAt: /* @__PURE__ */ new Date()
            }
          });
        }
      } catch (err) {
        logServerError(err, "db.updateMeal.prisma");
      }
    }
    this.addAuditLog({
      bookingId: "",
      bookingCode: updated.code || "MENU_UPDATE",
      action: "\u062A\u062D\u062F\u064A\u062B \u0648\u062C\u0628\u0629 \u0641\u064A \u0627\u0644\u0645\u0646\u064A\u0648",
      performedBy,
      details: `\u062A\u0645 \u062A\u062D\u062F\u064A\u062B \u0627\u0644\u0648\u062C\u0628\u0629 ${updated.code} (${updated.name}). \u0645\u0648\u0632\u0639: ${updated.distributorPrice} \u062C\u060C \u0645\u0635\u0646\u0639: ${updated.factoryPrice} \u062C.`
    });
    saveLocalDB(memoryDB);
    return updated;
  },
  async findBookingByIdempotencyKey(idempotencyKey) {
    const cleanKey = (idempotencyKey || "").trim();
    if (!cleanKey) return null;
    const marker = `[idempotency:${cleanKey}]`;
    if (databaseUrl) {
      try {
        const client = getPrismaClient();
        if (client) {
          try {
            const byCol = await client.booking.findUnique({
              where: { idempotencyKey: cleanKey },
              select: { id: true }
            });
            if (byCol?.id) {
              return await this.getBookingByPrimaryId(byCol.id);
            }
          } catch (colErr) {
            if (!isMissingBookingSourceOrIdempotencyColumnError(colErr)) {
              logServerError(colErr, "db.findBookingByIdempotencyKey.column.prisma");
            }
          }
          const log = await client.auditLog.findFirst({
            where: { details: { contains: marker } },
            orderBy: { timestamp: "desc" }
          });
          if (log?.bookingId) {
            return await this.getBookingByPrimaryId(log.bookingId);
          }
          if (log?.bookingCode) {
            return await this.getBookingById(log.bookingCode);
          }
        }
      } catch (err) {
        logServerError(err, "db.findBookingByIdempotencyKey.prisma");
      }
    }
    memoryDB = loadLocalDB();
    const memByKey = memoryDB.bookings.find((b) => b.idempotencyKey === cleanKey);
    if (memByKey) {
      return await this.getBookingByPrimaryId(memByKey.id);
    }
    const memLog = memoryDB.auditLogs.find((al) => (al.details || "").includes(marker));
    if (memLog) {
      if (memLog.bookingId) {
        const found = await this.getBookingByPrimaryId(memLog.bookingId);
        if (found) return found;
      }
      if (memLog.bookingCode) {
        const found = await this.getBookingById(memLog.bookingCode);
        if (found) return found;
      }
    }
    return null;
  },
  async createBooking(data) {
    if (data.idempotencyKey) {
      const existing = await this.findBookingByIdempotencyKey(data.idempotencyKey);
      if (existing) {
        return existing;
      }
    }
    memoryDB = loadLocalDB();
    const availableMeals = await this.getMeals(true);
    const mealPool = availableMeals.length > 0 ? availableMeals : memoryDB.meals;
    let totalMealsCount = 0;
    let totalDistributorPrice = 0;
    let totalFactoryPrice = 0;
    const validatedItems = data.items.map((item) => {
      const meal = mealPool.find((m) => m.code === item.mealCode && m.isActive !== false) || memoryDB.meals.find((m) => m.code === item.mealCode && m.isActive !== false);
      if (!meal) {
        throw new Error(`\u0627\u0644\u0648\u062C\u0628\u0629 ${item.mealCode} \u063A\u064A\u0631 \u0645\u0648\u062C\u0648\u062F\u0629 \u0623\u0648 \u063A\u064A\u0631 \u0645\u062A\u0627\u062D\u0629 \u0641\u064A \u0627\u0644\u0645\u0646\u064A\u0648 \u0627\u0644\u0631\u0633\u0645\u064A`);
      }
      const quantity = Math.max(1, Math.floor(Number(item.quantity) || 0));
      const sweetOpt = item.orientalSweetOption === "add_with_juice" || item.orientalSweetOption === "replace_juice" ? item.orientalSweetOption : "none";
      const effectiveDrink = sweetOpt === "replace_juice" ? "standard" : item.drinkOption === "no_juice" || item.drinkOption === "pepsi" ? item.drinkOption : "standard";
      let orientalSweetDistributorDelta = 0;
      let orientalSweetFactoryDelta = 0;
      let sweetLabel = void 0;
      if (sweetOpt === "add_with_juice") {
        orientalSweetDistributorDelta = CELEBRE_CONFIG.orientalSweetAdjustments.addWithJuiceCustomer;
        orientalSweetFactoryDelta = CELEBRE_CONFIG.orientalSweetAdjustments.addWithJuiceFactory;
        sweetLabel = "\u0625\u0636\u0627\u0641\u0629 \u0642\u0637\u0639\u0629 \u0634\u0631\u0642\u064A \u0645\u0639 \u0627\u0644\u0639\u0635\u064A\u0631 (+20 \u062C)";
      } else if (sweetOpt === "replace_juice") {
        orientalSweetDistributorDelta = CELEBRE_CONFIG.orientalSweetAdjustments.replaceJuiceCustomer;
        orientalSweetFactoryDelta = CELEBRE_CONFIG.orientalSweetAdjustments.replaceJuiceFactory;
        sweetLabel = "\u0627\u0633\u062A\u0628\u062F\u0627\u0644 \u0627\u0644\u0639\u0635\u064A\u0631 \u0628\u0642\u0637\u0639\u0629 \u0634\u0631\u0642\u064A (+15 \u062C)";
      }
      let distributorDrinkDelta = 0;
      let factoryDrinkDelta = 0;
      if (sweetOpt !== "replace_juice" && meal.hasJuice) {
        if (effectiveDrink === "no_juice") {
          distributorDrinkDelta = -CELEBRE_CONFIG.drinkAdjustments.noJuiceDiscount;
          factoryDrinkDelta = -FACTORY_PEPSI_ACCOUNTING.totalJuiceDeduction;
        } else if (effectiveDrink === "pepsi") {
          distributorDrinkDelta = CELEBRE_CONFIG.drinkAdjustments.pepsiExtra;
          factoryDrinkDelta = FACTORY_PEPSI_ACCOUNTING.netAdjustment;
        }
      }
      const baseDistributorPrice = meal.distributorPrice;
      const unitDistributorPrice = Math.max(0, baseDistributorPrice + distributorDrinkDelta + orientalSweetDistributorDelta);
      const itemTotalDistributorPrice = unitDistributorPrice * quantity;
      const baseFactoryPrice = meal.factoryPrice || 0;
      const unitFactoryPrice = Math.max(0, baseFactoryPrice + factoryDrinkDelta + orientalSweetFactoryDelta);
      const itemTotalFactoryPrice = unitFactoryPrice * quantity;
      totalMealsCount += quantity;
      totalDistributorPrice += itemTotalDistributorPrice;
      totalFactoryPrice += itemTotalFactoryPrice;
      return {
        mealId: meal.id || meal.code,
        mealCode: meal.code,
        mealName: meal.name,
        ingredients: meal.ingredients,
        category: meal.category,
        quantity,
        drinkOption: effectiveDrink,
        orientalSweetOption: sweetOpt,
        orientalSweetLabel: sweetLabel,
        orientalSweetDistributorAdjustment: orientalSweetDistributorDelta,
        baseDistributorPrice,
        unitDistributorPrice,
        totalDistributorPrice: itemTotalDistributorPrice,
        baseFactoryPrice,
        factoryDrinkAdjustment: factoryDrinkDelta,
        factoryOrientalSweetAdjustment: orientalSweetFactoryDelta,
        unitFactoryPrice,
        totalFactoryPrice: itemTotalFactoryPrice
      };
    });
    if (totalMealsCount < 50) {
      throw new Error(`\u0627\u0644\u062D\u062F \u0627\u0644\u0623\u062F\u0646\u0649 \u0644\u0644\u0637\u0644\u0628 50 \u0648\u062C\u0628\u0629. \u0625\u062C\u0645\u0627\u0644\u064A \u0639\u062F\u062F \u0627\u0644\u0648\u062C\u0628\u0627\u062A \u0627\u0644\u0645\u062D\u062F\u062F\u0629 (${totalMealsCount} \u0648\u062C\u0628\u0629) \u0623\u0642\u0644 \u0645\u0646 \u0627\u0644\u062D\u062F \u0627\u0644\u0623\u062F\u0646\u0649.`);
    }
    let bookingCode = generateBookingCode();
    let collisionAttempts = 0;
    while (memoryDB.bookings.some((b) => b.bookingCode === bookingCode) && collisionAttempts < 10) {
      bookingCode = generateBookingCode();
      collisionAttempts++;
    }
    const securityCode = generateSecurityCode();
    const now = (/* @__PURE__ */ new Date()).toISOString();
    const isTest = data.isTest ?? Boolean(
      data.customerName.includes("\u062A\u062C\u0631\u064A\u0628") || data.notes && data.notes.includes("\u062A\u062C\u0631\u064A\u0628") || data.eventName.includes("\u062A\u062C\u0631\u064A\u0628")
    );
    const bookingSource = data.source === "Facebook Messenger" ? "Facebook Messenger" : data.source === "\u0627\u0644\u0645\u0648\u0642\u0639 \u0627\u0644\u0625\u0644\u0643\u062A\u0631\u0648\u0646\u064A" ? "\u0627\u0644\u0645\u0648\u0642\u0639 \u0627\u0644\u0625\u0644\u0643\u062A\u0631\u0648\u0646\u064A" : "\u063A\u064A\u0631 \u0645\u062D\u062F\u062F";
    const initialStatusNotes = bookingSource === "Facebook Messenger" ? "\u062D\u062C\u0632 \u0645\u0628\u062F\u0626\u064A \u062C\u062F\u064A\u062F \u0645\u0633\u062C\u0644 \u0639\u0628\u0631 Facebook Messenger" : bookingSource === "\u0627\u0644\u0645\u0648\u0642\u0639 \u0627\u0644\u0625\u0644\u0643\u062A\u0631\u0648\u0646\u064A" ? "\u062D\u062C\u0632 \u0645\u0628\u062F\u0626\u064A \u062C\u062F\u064A\u062F \u0645\u0633\u062C\u0644 \u0639\u0628\u0631 \u0627\u0644\u0645\u0648\u0642\u0639 \u0627\u0644\u0625\u0644\u0643\u062A\u0631\u0648\u0646\u064A" : "\u062D\u062C\u0632 \u0645\u0628\u062F\u0626\u064A \u062C\u062F\u064A\u062F \u0645\u0633\u062C\u0644 \u0641\u064A \u0627\u0644\u0646\u0638\u0627\u0645";
    const cleanIdempotencyKey = data.idempotencyKey?.trim() || void 0;
    const newBooking = {
      id: `bk-${Date.now()}-${Math.floor(Math.random() * 1e3)}`,
      bookingCode,
      securityCode,
      customerName: data.customerName.trim(),
      customerPhone: data.customerPhone.trim(),
      customerWhatsapp: data.customerWhatsapp?.trim() || data.customerPhone.trim(),
      preferredContact: data.preferredContact,
      eventName: data.eventName.trim(),
      eventDate: data.eventDate,
      deliveryTime: data.deliveryTime,
      deliveryGovernorate: data.deliveryGovernorate,
      deliveryAddress: data.deliveryAddress.trim(),
      notes: data.notes?.trim() || "",
      items: validatedItems,
      totalMealsCount,
      totalDistributorPrice,
      totalFactoryPrice,
      profitMargin: totalDistributorPrice - totalFactoryPrice,
      paidAmount: 0,
      remainingAmount: totalDistributorPrice,
      status: "INITIAL",
      statusNotes: initialStatusNotes,
      source: bookingSource,
      idempotencyKey: cleanIdempotencyKey,
      isTest,
      version: 1,
      createdAt: now,
      updatedAt: now
    };
    memoryDB.bookings.unshift(newBooking);
    saveLocalDB(memoryDB);
    if (databaseUrl) {
      try {
        const client = getPrismaClient();
        if (client) {
          const baseCreateData = {
            id: newBooking.id,
            bookingCode: newBooking.bookingCode,
            securityCode: newBooking.securityCode,
            customerName: newBooking.customerName,
            customerPhone: newBooking.customerPhone,
            customerWhatsapp: newBooking.customerWhatsapp,
            preferredContact: newBooking.preferredContact,
            eventName: newBooking.eventName,
            eventDate: newBooking.eventDate,
            deliveryTime: newBooking.deliveryTime,
            deliveryGovernorate: newBooking.deliveryGovernorate,
            deliveryAddress: newBooking.deliveryAddress,
            notes: newBooking.notes,
            totalMealsCount: newBooking.totalMealsCount,
            totalDistributorPrice: newBooking.totalDistributorPrice,
            totalFactoryPrice: newBooking.totalFactoryPrice,
            profitMargin: newBooking.profitMargin,
            paidAmount: 0,
            remainingAmount: newBooking.remainingAmount,
            status: "INITIAL",
            statusNotes: newBooking.statusNotes,
            isTest,
            version: 1,
            items: {
              create: validatedItems.map((it) => ({
                mealId: it.mealId,
                mealCode: it.mealCode,
                mealName: it.mealName,
                category: it.category,
                ingredients: it.ingredients,
                quantity: it.quantity,
                drinkOption: it.drinkOption,
                orientalSweetOption: it.orientalSweetOption || "none",
                baseDistributorPrice: it.baseDistributorPrice,
                unitDistributorPrice: it.unitDistributorPrice,
                totalDistributorPrice: it.totalDistributorPrice,
                baseFactoryPrice: it.baseFactoryPrice,
                unitFactoryPrice: it.unitFactoryPrice,
                totalFactoryPrice: it.totalFactoryPrice
              }))
            }
          };
          try {
            await client.booking.create({
              data: {
                ...baseCreateData,
                source: bookingSource,
                idempotencyKey: cleanIdempotencyKey || null
              },
              select: { id: true }
            });
          } catch (createErr) {
            if (createErr?.code === "P2002" && cleanIdempotencyKey) {
              const concurrentExisting = await this.findBookingByIdempotencyKey(cleanIdempotencyKey);
              if (concurrentExisting) {
                memoryDB.bookings = memoryDB.bookings.filter((b) => b.id !== newBooking.id);
                saveLocalDB(memoryDB);
                return concurrentExisting;
              }
            }
            if (isMissingBookingSourceOrIdempotencyColumnError(createErr)) {
              await client.booking.create({
                data: baseCreateData,
                select: { id: true }
              });
            } else {
              throw createErr;
            }
          }
        }
      } catch (err) {
        const sanitized = logServerError(err, "db.createBooking.prisma");
        if (process.env.STRICT_DB === "true" || data.strictPersistence) {
          memoryDB.bookings = memoryDB.bookings.filter((b) => b.id !== newBooking.id);
          saveLocalDB(memoryDB);
          const strictError = new Error(sanitized.errorMessage);
          strictError.code = sanitized.errorCode;
          throw strictError;
        }
      }
    }
    const idempotencyMarker = cleanIdempotencyKey ? ` [idempotency:${cleanIdempotencyKey}]` : "";
    const auditPerformedBy = bookingSource === "Facebook Messenger" ? "\u0627\u0644\u0639\u0645\u064A\u0644 (Facebook Messenger)" : bookingSource === "\u0627\u0644\u0645\u0648\u0642\u0639 \u0627\u0644\u0625\u0644\u0643\u062A\u0631\u0648\u0646\u064A" ? "\u0627\u0644\u0639\u0645\u064A\u0644 (\u0627\u0644\u0645\u0648\u0642\u0639 \u0627\u0644\u0625\u0644\u0643\u062A\u0631\u0648\u0646\u064A)" : "\u0627\u0644\u0639\u0645\u064A\u0644 (\u063A\u064A\u0631 \u0645\u062D\u062F\u062F)";
    await this.addAuditLog({
      bookingId: newBooking.id,
      bookingCode: newBooking.bookingCode,
      action: "\u0625\u0646\u0634\u0627\u0621 \u062D\u062C\u0632 \u0645\u0628\u062F\u0626\u064A",
      performedBy: auditPerformedBy,
      details: `\u062A\u0645 \u0625\u0646\u0634\u0627\u0621 \u0627\u0644\u062D\u062C\u0632 \u0631\u0642\u0645 ${bookingCode} \u0639\u0628\u0631 \u0645\u0635\u062F\u0631: ${bookingSource} \u0628\u0625\u062C\u0645\u0627\u0644\u064A ${totalMealsCount} \u0648\u062C\u0628\u0629 \u0648\u0642\u064A\u0645\u0629 ${totalDistributorPrice} \u062C\u0646\u064A\u0647.${idempotencyMarker}`
    });
    saveLocalDB(memoryDB);
    return newBooking;
  },
  async getBookings(filters) {
    if (databaseUrl) {
      try {
        const client = getPrismaClient();
        if (client) {
          const whereClause = {};
          if (filters?.status && filters.status !== "ALL") {
            whereClause.status = filters.status;
          }
          if (filters?.search) {
            const q = filters.search.trim();
            whereClause.OR = [
              { bookingCode: { contains: q, mode: "insensitive" } },
              { customerName: { contains: q, mode: "insensitive" } },
              { customerPhone: { contains: q } },
              { eventName: { contains: q, mode: "insensitive" } }
            ];
          }
          const bookingInclude = {
            items: true,
            payments: true,
            factoryOrders: {
              include: {
                payments: { orderBy: { createdAt: "desc" } }
              },
              orderBy: { createdAt: "desc" }
            },
            auditLogs: true
          };
          let dbBookings;
          try {
            dbBookings = await client.booking.findMany({
              where: whereClause,
              include: bookingInclude,
              orderBy: { createdAt: "desc" }
            });
          } catch (queryErr) {
            if (isMissingBookingSourceOrIdempotencyColumnError(queryErr)) {
              dbBookings = await client.booking.findMany({
                where: whereClause,
                select: {
                  ...LEGACY_BOOKING_SELECT,
                  ...bookingInclude
                },
                orderBy: { createdAt: "desc" }
              });
            } else if (isSchemaMismatchError(queryErr)) {
              await ensureColumnsReady(client).catch(() => {
              });
              try {
                dbBookings = await client.booking.findMany({
                  where: whereClause,
                  include: bookingInclude,
                  orderBy: { createdAt: "desc" }
                });
              } catch (retryErr) {
                if (isMissingBookingSourceOrIdempotencyColumnError(retryErr)) {
                  dbBookings = await client.booking.findMany({
                    where: whereClause,
                    select: {
                      ...LEGACY_BOOKING_SELECT,
                      ...bookingInclude
                    },
                    orderBy: { createdAt: "desc" }
                  });
                } else {
                  throw retryErr;
                }
              }
            } else {
              throw queryErr;
            }
          }
          if (dbBookings && dbBookings.length > 0) {
            return dbBookings.map((b) => ({
              id: b.id,
              bookingCode: b.bookingCode,
              securityCode: b.securityCode,
              customerName: b.customerName,
              customerPhone: b.customerPhone,
              customerWhatsapp: b.customerWhatsapp || b.customerPhone,
              preferredContact: b.preferredContact || "whatsapp",
              eventName: b.eventName,
              eventDate: b.eventDate,
              deliveryTime: b.deliveryTime,
              deliveryGovernorate: b.deliveryGovernorate,
              deliveryAddress: b.deliveryAddress,
              notes: b.notes || "",
              totalMealsCount: b.totalMealsCount,
              totalDistributorPrice: b.totalDistributorPrice,
              totalFactoryPrice: b.totalFactoryPrice || 0,
              profitMargin: b.profitMargin || b.totalDistributorPrice - (b.totalFactoryPrice || 0),
              paidAmount: b.paidAmount,
              remainingAmount: b.remainingAmount,
              status: b.status || "INITIAL",
              statusNotes: b.statusNotes || "",
              source: resolveBookingSource(b),
              idempotencyKey: b.idempotencyKey || void 0,
              isTest: b.isTest ?? (b.bookingCode === "CLB-2026-1699" || b.customerName.includes("\u062A\u062C\u0631\u064A\u0628")),
              version: b.version,
              createdAt: b.createdAt.toISOString(),
              updatedAt: b.updatedAt.toISOString(),
              items: b.items.map((it) => {
                const sweetOpt = it.orientalSweetOption || "none";
                const sweetDist = sweetOpt === "add_with_juice" ? 20 : sweetOpt === "replace_juice" ? 15 : 0;
                const sweetFact = sweetOpt === "add_with_juice" ? 10 : sweetOpt === "replace_juice" ? 5 : 0;
                return {
                  mealId: it.mealId || it.mealCode,
                  mealCode: it.mealCode,
                  mealName: it.mealName,
                  category: it.category,
                  ingredients: it.ingredients,
                  quantity: it.quantity,
                  drinkOption: it.drinkOption || "standard",
                  orientalSweetOption: sweetOpt,
                  orientalSweetLabel: sweetOpt === "add_with_juice" ? "\u0625\u0636\u0627\u0641\u0629 \u0642\u0637\u0639\u0629 \u0634\u0631\u0642\u064A \u0645\u0639 \u0627\u0644\u0639\u0635\u064A\u0631 (+20 \u062C)" : sweetOpt === "replace_juice" ? "\u0627\u0633\u062A\u0628\u062F\u0627\u0644 \u0627\u0644\u0639\u0635\u064A\u0631 \u0628\u0642\u0637\u0639\u0629 \u0634\u0631\u0642\u064A (+15 \u062C)" : void 0,
                  orientalSweetDistributorAdjustment: sweetDist,
                  factoryOrientalSweetAdjustment: sweetFact,
                  baseDistributorPrice: it.baseDistributorPrice,
                  unitDistributorPrice: it.unitDistributorPrice,
                  totalDistributorPrice: it.totalDistributorPrice,
                  baseFactoryPrice: it.baseFactoryPrice || 0,
                  unitFactoryPrice: it.unitFactoryPrice || 0,
                  totalFactoryPrice: it.totalFactoryPrice || 0
                };
              }),
              payments: b.payments.map((p) => ({
                id: p.id,
                bookingId: p.bookingId,
                amount: p.amount,
                method: p.method,
                date: p.date,
                notes: p.notes || "",
                receiptNumber: p.receiptNumber || "",
                status: p.notes && p.notes.includes("[\u0645\u0644\u063A\u0627\u0629") ? "CANCELLED" : "VALID",
                createdAt: p.createdAt.toISOString()
              })),
              factoryOrders: (b.factoryOrders || []).map((fo) => hydrateFactoryOrderFinancials(fo)),
              auditLogs: b.auditLogs.map((al) => ({
                id: al.id,
                bookingId: al.bookingId || "",
                bookingCode: al.bookingCode || b.bookingCode || "",
                action: al.action,
                performedBy: al.performedBy,
                details: al.details,
                timestamp: al.timestamp.toISOString()
              }))
            }));
          }
        }
      } catch (err) {
        logServerError(err, "db.getBookings.prisma");
      }
    }
    memoryDB = loadLocalDB();
    let results = [...memoryDB.bookings];
    if (filters?.status && filters.status !== "ALL") {
      results = results.filter((b) => b.status === filters.status);
    }
    if (filters?.search) {
      const q = filters.search.toLowerCase().trim();
      results = results.filter(
        (b) => b.bookingCode.toLowerCase().includes(q) || b.customerName.toLowerCase().includes(q) || b.customerPhone.includes(q) || b.eventName.toLowerCase().includes(q)
      );
    }
    return results.map((b) => {
      const bookingAuditLogs = memoryDB.auditLogs.filter((al) => al.bookingId === b.id);
      return {
        ...b,
        source: resolveBookingSource(b),
        isTest: b.isTest ?? (b.bookingCode === "CLB-2026-1699" || b.customerName.includes("\u062A\u062C\u0631\u064A\u0628")),
        payments: memoryDB.payments.filter((p) => p.bookingId === b.id),
        factoryOrders: memoryDB.factoryOrders.filter((fo) => fo.bookingId === b.id).map((fo) => hydrateFactoryOrderFinancials(
          fo,
          (memoryDB.factoryPayments || []).filter((p) => p.factoryOrderId ? p.factoryOrderId === fo.id : p.factoryOrderNumber === fo.orderNumber)
        )),
        auditLogs: bookingAuditLogs
      };
    });
  },
  async getBookingById(id) {
    if (databaseUrl) {
      try {
        const client = getPrismaClient();
        if (client) {
          let b2 = null;
          const bookingDetailInclude = {
            items: true,
            payments: true,
            factoryOrders: {
              include: {
                payments: { orderBy: { createdAt: "desc" } }
              },
              orderBy: { createdAt: "desc" }
            },
            auditLogs: true
          };
          try {
            b2 = await client.booking.findFirst({
              where: {
                OR: [
                  { id },
                  { bookingCode: id }
                ]
              },
              include: bookingDetailInclude
            });
          } catch (findErr) {
            if (isMissingBookingSourceOrIdempotencyColumnError(findErr)) {
              b2 = await client.booking.findFirst({
                where: {
                  OR: [
                    { id },
                    { bookingCode: id }
                  ]
                },
                select: {
                  ...LEGACY_BOOKING_SELECT,
                  ...bookingDetailInclude
                }
              });
            } else if (isSchemaMismatchError(findErr)) {
              await ensureColumnsReady(client).catch(() => {
              });
              try {
                b2 = await client.booking.findFirst({
                  where: {
                    OR: [
                      { id },
                      { bookingCode: id }
                    ]
                  },
                  include: bookingDetailInclude
                });
              } catch (retryErr) {
                if (isMissingBookingSourceOrIdempotencyColumnError(retryErr)) {
                  b2 = await client.booking.findFirst({
                    where: {
                      OR: [
                        { id },
                        { bookingCode: id }
                      ]
                    },
                    select: {
                      ...LEGACY_BOOKING_SELECT,
                      ...bookingDetailInclude
                    }
                  });
                } else {
                  throw retryErr;
                }
              }
            } else {
              throw findErr;
            }
          }
          if (b2) {
            return {
              id: b2.id,
              bookingCode: b2.bookingCode,
              securityCode: b2.securityCode,
              customerName: b2.customerName,
              customerPhone: b2.customerPhone,
              customerWhatsapp: b2.customerWhatsapp || b2.customerPhone,
              preferredContact: b2.preferredContact || "whatsapp",
              eventName: b2.eventName,
              eventDate: b2.eventDate,
              deliveryTime: b2.deliveryTime,
              deliveryGovernorate: b2.deliveryGovernorate,
              deliveryAddress: b2.deliveryAddress,
              notes: b2.notes || "",
              totalMealsCount: b2.totalMealsCount,
              totalDistributorPrice: b2.totalDistributorPrice,
              totalFactoryPrice: b2.totalFactoryPrice || 0,
              profitMargin: b2.profitMargin || b2.totalDistributorPrice - (b2.totalFactoryPrice || 0),
              paidAmount: b2.paidAmount,
              remainingAmount: b2.remainingAmount,
              status: b2.status || "INITIAL",
              statusNotes: b2.statusNotes || "",
              source: resolveBookingSource(b2),
              idempotencyKey: b2.idempotencyKey || void 0,
              isTest: b2.isTest ?? (b2.bookingCode === "CLB-2026-1699" || b2.customerName.includes("\u062A\u062C\u0631\u064A\u0628")),
              version: b2.version,
              createdAt: b2.createdAt.toISOString(),
              updatedAt: b2.updatedAt.toISOString(),
              items: (b2.items || []).map((it) => {
                const sweetOpt = it.orientalSweetOption || "none";
                const sweetDist = sweetOpt === "add_with_juice" ? 20 : sweetOpt === "replace_juice" ? 15 : 0;
                const sweetFact = sweetOpt === "add_with_juice" ? 10 : sweetOpt === "replace_juice" ? 5 : 0;
                return {
                  mealId: it.mealId || it.mealCode,
                  mealCode: it.mealCode,
                  mealName: it.mealName,
                  category: it.category,
                  ingredients: it.ingredients,
                  quantity: it.quantity,
                  drinkOption: it.drinkOption || "standard",
                  orientalSweetOption: sweetOpt,
                  orientalSweetLabel: sweetOpt === "add_with_juice" ? "\u0625\u0636\u0627\u0641\u0629 \u0642\u0637\u0639\u0629 \u0634\u0631\u0642\u064A \u0645\u0639 \u0627\u0644\u0639\u0635\u064A\u0631 (+20 \u062C)" : sweetOpt === "replace_juice" ? "\u0627\u0633\u062A\u0628\u062F\u0627\u0644 \u0627\u0644\u0639\u0635\u064A\u0631 \u0628\u0642\u0637\u0639\u0629 \u0634\u0631\u0642\u064A (+15 \u062C)" : void 0,
                  orientalSweetDistributorAdjustment: sweetDist,
                  factoryOrientalSweetAdjustment: sweetFact,
                  baseDistributorPrice: it.baseDistributorPrice,
                  unitDistributorPrice: it.unitDistributorPrice,
                  totalDistributorPrice: it.totalDistributorPrice,
                  baseFactoryPrice: it.baseFactoryPrice || 0,
                  unitFactoryPrice: it.unitFactoryPrice || 0,
                  totalFactoryPrice: it.totalFactoryPrice || 0
                };
              }),
              payments: (b2.payments || []).map((p) => ({
                id: p.id,
                bookingId: p.bookingId,
                amount: p.amount,
                method: p.method,
                date: p.date,
                notes: p.notes || "",
                receiptNumber: p.receiptNumber || "",
                status: p.notes && p.notes.includes("[\u0645\u0644\u063A\u0627\u0629") ? "CANCELLED" : "VALID",
                createdAt: p.createdAt.toISOString()
              })),
              factoryOrders: (b2.factoryOrders || []).map((fo) => hydrateFactoryOrderFinancials(fo)),
              auditLogs: (b2.auditLogs || []).map((al) => ({
                id: al.id,
                bookingId: al.bookingId || "",
                bookingCode: al.bookingCode || b2.bookingCode || "",
                action: al.action,
                performedBy: al.performedBy,
                details: al.details,
                timestamp: al.timestamp.toISOString()
              }))
            };
          }
        }
      } catch (err) {
        logServerError(err, "db.getBookingById.prisma");
      }
    }
    memoryDB = loadLocalDB();
    const b = memoryDB.bookings.find((item) => item.id === id || item.bookingCode === id);
    if (!b) return null;
    const bookingAuditLogs = memoryDB.auditLogs.filter((al) => al.bookingId === b.id);
    return {
      ...b,
      source: resolveBookingSource(b),
      isTest: b.isTest ?? (b.bookingCode === "CLB-2026-1699" || b.customerName.includes("\u062A\u062C\u0631\u064A\u0628")),
      payments: memoryDB.payments.filter((p) => p.bookingId === b.id),
      factoryOrders: memoryDB.factoryOrders.filter((fo) => fo.bookingId === b.id).map((fo) => hydrateFactoryOrderFinancials(
        fo,
        (memoryDB.factoryPayments || []).filter((p) => p.factoryOrderId ? p.factoryOrderId === fo.id : p.factoryOrderNumber === fo.orderNumber)
      )),
      auditLogs: bookingAuditLogs
    };
  },
  /**
   * Authoritative lookup strictly by primary key ID (b.id).
   * Used for all update, delete, payment, and status modification operations.
   * NEVER falls back to bookingCode to guarantee total data isolation.
   */
  async getBookingByPrimaryId(bookingId) {
    if (!bookingId || typeof bookingId !== "string") return null;
    const cleanId = bookingId.trim();
    if (!cleanId) return null;
    if (databaseUrl) {
      try {
        const client = getPrismaClient();
        if (client) {
          let dbBooking = null;
          const primaryInclude = {
            items: true,
            payments: { orderBy: { createdAt: "desc" } },
            factoryOrders: {
              include: {
                payments: { orderBy: { createdAt: "desc" } }
              },
              orderBy: { createdAt: "desc" }
            },
            auditLogs: { orderBy: { timestamp: "desc" } }
          };
          try {
            dbBooking = await client.booking.findUnique({
              where: { id: cleanId },
              include: primaryInclude
            });
          } catch (findErr) {
            if (isMissingBookingSourceOrIdempotencyColumnError(findErr)) {
              dbBooking = await client.booking.findUnique({
                where: { id: cleanId },
                select: {
                  ...LEGACY_BOOKING_SELECT,
                  ...primaryInclude
                }
              });
            } else if (isSchemaMismatchError(findErr)) {
              await ensureColumnsReady(client).catch(() => {
              });
              try {
                dbBooking = await client.booking.findUnique({
                  where: { id: cleanId },
                  include: primaryInclude
                });
              } catch (retryErr) {
                if (isMissingBookingSourceOrIdempotencyColumnError(retryErr)) {
                  dbBooking = await client.booking.findUnique({
                    where: { id: cleanId },
                    select: {
                      ...LEGACY_BOOKING_SELECT,
                      ...primaryInclude
                    }
                  });
                } else {
                  throw retryErr;
                }
              }
            } else {
              throw findErr;
            }
          }
          if (dbBooking) {
            return {
              id: dbBooking.id,
              bookingCode: dbBooking.bookingCode,
              securityCode: dbBooking.securityCode,
              customerName: dbBooking.customerName,
              customerPhone: dbBooking.customerPhone,
              customerWhatsapp: dbBooking.customerWhatsapp || void 0,
              preferredContact: dbBooking.preferredContact,
              eventName: dbBooking.eventName,
              eventDate: dbBooking.eventDate,
              deliveryTime: dbBooking.deliveryTime,
              deliveryGovernorate: dbBooking.deliveryGovernorate,
              deliveryAddress: dbBooking.deliveryAddress,
              notes: dbBooking.notes || "",
              totalMealsCount: dbBooking.totalMealsCount,
              totalDistributorPrice: dbBooking.totalDistributorPrice,
              totalFactoryPrice: dbBooking.totalFactoryPrice ?? void 0,
              profitMargin: dbBooking.profitMargin ?? void 0,
              paidAmount: dbBooking.paidAmount,
              remainingAmount: dbBooking.remainingAmount,
              status: dbBooking.status,
              statusNotes: dbBooking.statusNotes || "",
              source: resolveBookingSource(dbBooking),
              idempotencyKey: dbBooking.idempotencyKey || void 0,
              isTest: dbBooking.isTest,
              version: dbBooking.version,
              createdAt: dbBooking.createdAt.toISOString(),
              updatedAt: dbBooking.updatedAt.toISOString(),
              items: (dbBooking.items || []).map((it) => {
                const sweetOpt = it.orientalSweetOption || "none";
                const sweetDist = sweetOpt === "add_with_juice" ? 20 : sweetOpt === "replace_juice" ? 15 : 0;
                const sweetFact = sweetOpt === "add_with_juice" ? 10 : sweetOpt === "replace_juice" ? 5 : 0;
                return {
                  mealId: it.mealId,
                  mealCode: it.mealCode,
                  mealName: it.mealName,
                  category: it.category,
                  ingredients: it.ingredients,
                  quantity: it.quantity,
                  drinkOption: it.drinkOption,
                  orientalSweetOption: sweetOpt,
                  orientalSweetLabel: sweetOpt === "add_with_juice" ? "\u0625\u0636\u0627\u0641\u0629 \u0642\u0637\u0639\u0629 \u0634\u0631\u0642\u064A \u0645\u0639 \u0627\u0644\u0639\u0635\u064A\u0631 (+20 \u062C)" : sweetOpt === "replace_juice" ? "\u0627\u0633\u062A\u0628\u062F\u0627\u0644 \u0627\u0644\u0639\u0635\u064A\u0631 \u0628\u0642\u0637\u0639\u0629 \u0634\u0631\u0642\u064A (+15 \u062C)" : void 0,
                  orientalSweetDistributorAdjustment: sweetDist,
                  factoryOrientalSweetAdjustment: sweetFact,
                  baseDistributorPrice: it.baseDistributorPrice,
                  unitDistributorPrice: it.unitDistributorPrice,
                  totalDistributorPrice: it.totalDistributorPrice,
                  baseFactoryPrice: it.baseFactoryPrice,
                  factoryDrinkAdjustment: it.factoryDrinkAdjustment ?? void 0,
                  unitFactoryPrice: it.unitFactoryPrice,
                  totalFactoryPrice: it.totalFactoryPrice
                };
              }),
              payments: dbBooking.payments.map((p) => ({
                id: p.id,
                bookingId: p.bookingId,
                amount: p.amount,
                method: p.method,
                date: p.date,
                notes: p.notes || "",
                receiptNumber: p.receiptNumber || void 0,
                recordedBy: p.recordedBy || "\u0627\u0644\u0625\u062F\u0627\u0631\u0629",
                status: p.status || "VALID",
                createdAt: p.createdAt.toISOString(),
                cancelledBy: p.cancelledBy || void 0,
                cancelledAt: p.cancelledAt?.toISOString() || void 0,
                cancelReason: p.cancelReason || void 0
              })),
              factoryOrders: (dbBooking.factoryOrders || []).map((fo) => hydrateFactoryOrderFinancials(fo)),
              auditLogs: dbBooking.auditLogs.map((al) => ({
                id: al.id,
                bookingId: al.bookingId,
                bookingCode: al.bookingCode,
                action: al.action,
                performedBy: al.performedBy,
                details: al.details,
                timestamp: al.timestamp.toISOString()
              }))
            };
          }
        }
      } catch (err) {
        logServerError(err, "db.getBookingByPrimaryId.prisma");
      }
    }
    memoryDB = loadLocalDB();
    const b = memoryDB.bookings.find((item) => item.id === cleanId);
    if (!b) return null;
    const bookingAuditLogs = memoryDB.auditLogs.filter((al) => al.bookingId === b.id);
    return {
      ...b,
      source: resolveBookingSource(b),
      payments: memoryDB.payments.filter((p) => p.bookingId === b.id),
      factoryOrders: memoryDB.factoryOrders.filter((fo) => fo.bookingId === b.id).map((fo) => hydrateFactoryOrderFinancials(
        fo,
        (memoryDB.factoryPayments || []).filter((p) => p.factoryOrderId ? p.factoryOrderId === fo.id : p.factoryOrderNumber === fo.orderNumber)
      )),
      auditLogs: bookingAuditLogs
    };
  },
  /**
   * Universal, resilient resolver for any booking identifier:
   * Accepts internal ID (UUID/timestamp ID) or external visible bookingCode (e.g. CLB-2026-XXXX).
   * Searches PostgreSQL primary key first, then unique bookingCode, then memoryDB,
   * guaranteeing consistent resolution across all admin operations without failing.
   */
  async resolveBookingAnyIdentifier(rawIdentifier) {
    if (!rawIdentifier || typeof rawIdentifier !== "string") return null;
    const clean = rawIdentifier.trim();
    if (!clean) return null;
    const byPrimary = await this.getBookingByPrimaryId(clean);
    if (byPrimary) return byPrimary;
    const byCodeOrId = await this.getBookingById(clean);
    if (byCodeOrId) return byCodeOrId;
    memoryDB = loadLocalDB();
    const mem = memoryDB.bookings.find((b) => b.id === clean || b.bookingCode === clean);
    if (mem) {
      return {
        ...mem,
        source: resolveBookingSource(mem),
        payments: memoryDB.payments.filter((p) => p.bookingId === mem.id),
        factoryOrders: memoryDB.factoryOrders.filter((fo) => fo.bookingId === mem.id),
        auditLogs: memoryDB.auditLogs.filter((al) => al.bookingId === mem.id)
      };
    }
    return null;
  },
  async trackBooking(bookingCode, verificationCode) {
    if (!bookingCode || typeof bookingCode !== "string" || !bookingCode.trim()) {
      return null;
    }
    const cleanCode = bookingCode.trim();
    const cleanVerify = (verificationCode || "").trim();
    if (databaseUrl) {
      try {
        const client = getPrismaClient();
        if (client) {
          const whereClause = {
            OR: [
              { bookingCode: { equals: cleanCode, mode: "insensitive" } },
              { bookingCode: { contains: cleanCode, mode: "insensitive" } },
              { id: cleanCode }
            ]
          };
          let dbBookings;
          try {
            dbBookings = await client.booking.findMany({
              where: whereClause,
              select: {
                ...PUBLIC_TRACKING_BOOKING_BASE_SELECT,
                items: { select: PUBLIC_TRACKING_ITEM_SELECT },
                payments: { select: PUBLIC_TRACKING_PAYMENT_SELECT }
              },
              take: 10
            });
          } catch (selectErr) {
            if (!isSchemaMismatchError(selectErr)) throw selectErr;
            dbBookings = await client.booking.findMany({
              where: whereClause,
              select: {
                ...PUBLIC_TRACKING_BOOKING_BASE_SELECT,
                items: { select: PUBLIC_TRACKING_ITEM_LEGACY_SELECT },
                payments: { select: PUBLIC_TRACKING_PAYMENT_SELECT }
              },
              take: 10
            });
          }
          const matched = dbBookings.find((b2) => isBookingCodeMatch(b2.bookingCode, cleanCode));
          if (matched && isVerificationMatch(matched.securityCode, matched.customerPhone, cleanVerify)) {
            const hasVerify2 = Boolean(cleanVerify);
            return buildPublicTrackedBooking(matched, matched.payments || [], hasVerify2);
          }
        }
      } catch (err) {
        logServerError(err, "db.trackBooking.prisma");
      }
    }
    memoryDB = loadLocalDB();
    const b = memoryDB.bookings.find(
      (item) => isBookingCodeMatch(item.bookingCode, cleanCode) && isVerificationMatch(item.securityCode, item.customerPhone, cleanVerify)
    );
    if (!b) return null;
    const hasVerify = Boolean(cleanVerify);
    const publicPayments = memoryDB.payments.filter((p) => p.bookingId === b.id);
    return buildPublicTrackedBooking(b, publicPayments, hasVerify);
  },
  async updateBooking(id, updates, performedBy = "\u0627\u0644\u0625\u062F\u0627\u0631\u0629") {
    const cleanId = (id || "").trim();
    if (!cleanId) return null;
    if (cleanId.startsWith("CLB-")) {
      throw new Error("\u0639\u0645\u0644\u064A\u0627\u062A \u062A\u0639\u062F\u064A\u0644 \u0627\u0644\u062D\u062C\u0632 \u062A\u062A\u0637\u0644\u0628 \u0627\u0644\u0645\u0639\u0631\u0641 \u0627\u0644\u0623\u0633\u0627\u0633\u064A bookingId \u0641\u0642\u0637 \u0648\u0644\u0627 \u062A\u0642\u0628\u0644 bookingCode \u0644\u0645\u0646\u0639 \u062A\u062F\u0627\u062E\u0644 \u0627\u0644\u0633\u062C\u0644\u0627\u062A.");
    }
    memoryDB = loadLocalDB();
    const idx = memoryDB.bookings.findIndex((b) => b.id === cleanId);
    if (idx === -1) return null;
    const current = memoryDB.bookings[idx];
    const prevStatus = current.status;
    let totalMealsCount = updates.totalMealsCount !== void 0 ? updates.totalMealsCount : current.totalMealsCount;
    let totalDistributor = updates.totalDistributorPrice !== void 0 ? updates.totalDistributorPrice : current.totalDistributorPrice;
    let totalFactory = updates.totalFactoryPrice !== void 0 ? updates.totalFactoryPrice : current.totalFactoryPrice || 0;
    if (updates.items && Array.isArray(updates.items)) {
      totalMealsCount = 0;
      totalDistributor = 0;
      totalFactory = 0;
      updates.items.forEach((it) => {
        totalMealsCount += it.quantity;
        totalDistributor += it.totalDistributorPrice;
        totalFactory += it.totalFactoryPrice || 0;
      });
    }
    const profitMargin = totalDistributor - totalFactory;
    const paidAmount = updates.paidAmount !== void 0 ? updates.paidAmount : current.paidAmount;
    const remainingAmount = Math.max(0, totalDistributor - paidAmount);
    const updated = {
      ...current,
      ...updates,
      totalMealsCount,
      totalDistributorPrice: totalDistributor,
      totalFactoryPrice: totalFactory,
      profitMargin,
      paidAmount,
      remainingAmount,
      version: current.version + 1,
      updatedAt: (/* @__PURE__ */ new Date()).toISOString()
    };
    memoryDB.bookings[idx] = updated;
    let auditDetail = `\u062A\u0645 \u062A\u062D\u062F\u064A\u062B \u0627\u0644\u062D\u062C\u0632 (\u0627\u0644\u0625\u0635\u062F\u0627\u0631 v${updated.version})`;
    if (updates.status && updates.status !== prevStatus) {
      auditDetail += `. \u062A\u063A\u064A\u064A\u0631 \u0627\u0644\u062D\u0627\u0644\u0629 \u0645\u0646 ${prevStatus} \u0625\u0644\u0649 ${updates.status}`;
    }
    this.addAuditLog({
      bookingId: updated.id,
      bookingCode: updated.bookingCode,
      action: "\u062A\u0639\u062F\u064A\u0644 \u0627\u0644\u062D\u062C\u0632",
      performedBy,
      details: auditDetail
    });
    saveLocalDB(memoryDB);
    return updated;
  },
  async addPayment(data, performedBy = "\u0627\u0644\u0625\u062F\u0627\u0631\u0629") {
    const numAmount = Number(data.amount);
    if (!numAmount || isNaN(numAmount) || numAmount <= 0) {
      throw new Error("\u0642\u064A\u0645\u0629 \u0627\u0644\u062F\u0641\u0639\u0629 \u064A\u062C\u0628 \u0623\u0646 \u062A\u0643\u0648\u0646 \u0623\u0643\u0628\u0631 \u0645\u0646 \u0627\u0644\u0635\u0641\u0631");
    }
    const rawIdInput = (data.bookingId || data.bookingCode || "").trim();
    if (!rawIdInput) {
      throw new Error("\u064A\u0631\u062C\u0649 \u062A\u062D\u062F\u064A\u062F \u0645\u0639\u0631\u0651\u0641 \u0627\u0644\u062D\u062C\u0632 \u0623\u0648 \u0643\u0648\u062F \u0627\u0644\u062D\u062C\u0632 \u0644\u062A\u0633\u062C\u064A\u0644 \u0627\u0644\u062F\u0641\u0639\u0629");
    }
    const cleanReceipt = (data.receiptNumber || "").trim();
    const paymentId = `pay-${Date.now()}-${Math.floor(Math.random() * 1e3)}`;
    const paymentDate = data.date || (/* @__PURE__ */ new Date()).toISOString().split("T")[0];
    const paymentNotes = (data.notes || "").trim();
    const now = (/* @__PURE__ */ new Date()).toISOString();
    const auditLogId = `log-${Date.now()}-${Math.floor(Math.random() * 1e3)}`;
    let finalPayment = null;
    let finalBooking = null;
    if (databaseUrl) {
      try {
        const client = getPrismaClient();
        if (client) {
          try {
            await ensureColumnsReady(client);
          } catch {
          }
          await client.$transaction(async (tx) => {
            let dbBooking = null;
            const safeFindBooking = async (whereClause) => {
              try {
                return await tx.booking.findFirst({
                  where: whereClause,
                  include: { payments: true, items: true }
                });
              } catch (lookupErr) {
                if (String(lookupErr?.message || "").includes("booking_items.")) {
                  return await tx.booking.findFirst({
                    where: whereClause,
                    include: { payments: true }
                  });
                }
                throw lookupErr;
              }
            };
            if (data.bookingId && !data.bookingId.startsWith("CLB-")) {
              dbBooking = await safeFindBooking({ id: data.bookingId.trim() });
            }
            const targetCode = data.bookingCode?.trim() || (rawIdInput.startsWith("CLB-") ? rawIdInput : null);
            if (!dbBooking && targetCode) {
              dbBooking = await safeFindBooking({ bookingCode: targetCode });
            }
            if (!dbBooking) {
              dbBooking = await safeFindBooking({
                OR: [
                  { id: rawIdInput },
                  { bookingCode: rawIdInput },
                  ...data.bookingCode ? [{ bookingCode: data.bookingCode.trim() }] : [],
                  ...data.bookingId ? [{ id: data.bookingId.trim() }, { bookingCode: data.bookingId.trim() }] : []
                ]
              });
            }
            if (!dbBooking) {
              memoryDB = loadLocalDB();
              const memBooking2 = memoryDB.bookings.find(
                (b) => b.id === rawIdInput || b.bookingCode === rawIdInput || data.bookingCode && b.bookingCode === data.bookingCode.trim() || data.bookingId && (b.id === data.bookingId.trim() || b.bookingCode === data.bookingId.trim())
              );
              if (memBooking2) {
                dbBooking = await tx.booking.create({
                  data: {
                    id: memBooking2.id,
                    bookingCode: memBooking2.bookingCode,
                    securityCode: memBooking2.securityCode || "0000",
                    customerName: memBooking2.customerName,
                    customerPhone: memBooking2.customerPhone,
                    customerWhatsapp: memBooking2.customerWhatsapp || memBooking2.customerPhone,
                    preferredContact: memBooking2.preferredContact || "whatsapp",
                    eventName: memBooking2.eventName,
                    eventDate: memBooking2.eventDate,
                    deliveryTime: memBooking2.deliveryTime,
                    deliveryGovernorate: memBooking2.deliveryGovernorate,
                    deliveryAddress: memBooking2.deliveryAddress,
                    notes: memBooking2.notes || "",
                    totalMealsCount: memBooking2.totalMealsCount,
                    totalDistributorPrice: memBooking2.totalDistributorPrice,
                    totalFactoryPrice: memBooking2.totalFactoryPrice,
                    profitMargin: memBooking2.profitMargin,
                    paidAmount: memBooking2.paidAmount || 0,
                    remainingAmount: memBooking2.remainingAmount,
                    status: memBooking2.status || "INITIAL",
                    statusNotes: memBooking2.statusNotes,
                    isTest: memBooking2.isTest ?? false,
                    version: memBooking2.version || 1,
                    items: {
                      create: (memBooking2.items || []).map((it) => ({
                        mealId: it.mealId || it.mealCode,
                        mealCode: it.mealCode,
                        mealName: it.mealName,
                        category: it.category || "standard",
                        ingredients: it.ingredients || "",
                        quantity: it.quantity,
                        drinkOption: it.drinkOption || "standard",
                        orientalSweetOption: it.orientalSweetOption || "none",
                        baseDistributorPrice: it.baseDistributorPrice,
                        unitDistributorPrice: it.unitDistributorPrice,
                        totalDistributorPrice: it.totalDistributorPrice,
                        baseFactoryPrice: it.baseFactoryPrice,
                        unitFactoryPrice: it.unitFactoryPrice,
                        totalFactoryPrice: it.totalFactoryPrice
                      }))
                    }
                  },
                  include: { payments: true, items: true }
                });
              }
            }
            if (!dbBooking) {
              throw new Error(`\u062A\u0639\u0630\u0631 \u0627\u0644\u0639\u062B\u0648\u0631 \u0639\u0644\u0649 \u0633\u062C\u0644 \u0627\u0644\u062D\u062C\u0632 \u0641\u064A \u0642\u0627\u0639\u062F\u0629 \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A (\u0627\u0644\u0645\u0639\u0631\u0651\u0641 \u0623\u0648 \u0627\u0644\u0643\u0648\u062F: "${rawIdInput}"). \u064A\u0631\u062C\u0649 \u0627\u0644\u062A\u0623\u0643\u062F \u0645\u0646 \u0635\u062D\u0629 \u0628\u064A\u0627\u0646\u0627\u062A \u0627\u0644\u062D\u062C\u0632.`);
            }
            const authoritativeBookingId = dbBooking.id;
            const authoritativeBookingCode = dbBooking.bookingCode;
            const activePayments = (dbBooking.payments || []).filter((p) => !p.notes || !p.notes.includes("[\u0645\u0644\u063A\u0627\u0629"));
            const currentPaid = activePayments.reduce((acc, p) => acc + Number(p.amount), 0);
            const currentRemaining = Math.max(0, dbBooking.totalDistributorPrice - currentPaid);
            if (numAmount > currentRemaining && !data.allowOverpayment) {
              throw new Error(`\u0642\u064A\u0645\u0629 \u0627\u0644\u062F\u0641\u0639\u0629 (${numAmount.toLocaleString("ar-EG")} \u062C) \u062A\u062A\u062C\u0627\u0648\u0632 \u0627\u0644\u0645\u0628\u0644\u063A \u0627\u0644\u0645\u062A\u0628\u0642\u064A \u0639\u0644\u0649 \u0627\u0644\u0639\u0645\u064A\u0644 (${currentRemaining.toLocaleString("ar-EG")} \u062C). \u0625\u0630\u0627 \u0643\u0627\u0646\u062A \u062F\u0641\u0639\u0629 \u062A\u0633\u0648\u064A\u0629 \u062E\u0627\u0635\u0629 \u0623\u0648 \u0632\u064A\u0627\u062F\u0629 \u0645\u0642\u0635\u0648\u062F\u0629\u060C \u064A\u0631\u062C\u0649 \u062A\u0641\u0639\u064A\u0644 \u062E\u064A\u0627\u0631 "\u0633\u0645\u0627\u062D \u0628\u0645\u0628\u0644\u063A \u062A\u0633\u0648\u064A\u0629 \u0632\u0627\u0626\u062F".`);
            }
            if (cleanReceipt) {
              const duplicate = activePayments.find((p) => p.receiptNumber && p.receiptNumber.trim() === cleanReceipt);
              if (duplicate) {
                throw new Error(`\u064A\u0648\u062C\u062F \u0628\u0627\u0644\u0641\u0639\u0644 \u062F\u0641\u0639\u0629 \u0645\u0633\u062C\u0644\u0629 \u0628\u0646\u0641\u0633 \u0631\u0642\u0645 \u0627\u0644\u0625\u064A\u0635\u0627\u0644 / \u0627\u0644\u0645\u0631\u062C\u0639 (${cleanReceipt}) \u0628\u0642\u064A\u0645\u0629 ${duplicate.amount} \u062C \u0644\u0647\u0630\u0627 \u0627\u0644\u062D\u062C\u0632.`);
              }
            }
            const newPaidAmount = currentPaid + numAmount;
            const newRemainingAmount = Math.max(0, dbBooking.totalDistributorPrice - newPaidAmount);
            const auditDetails = `\u062A\u0645 \u062A\u0633\u062C\u064A\u0644 \u062F\u0641\u0639\u0629 \u0628\u0642\u064A\u0645\u0629 ${numAmount} \u062C.\u0645 \u0628\u0637\u0631\u064A\u0642\u0629 (${data.method}) \u0644\u0644\u062D\u062C\u0632 ${authoritativeBookingCode}. \u0627\u0644\u0645\u0633\u062F\u062F \u0627\u0644\u062C\u062F\u064A\u062F: ${newPaidAmount} \u062C\u060C \u0627\u0644\u0645\u062A\u0628\u0642\u064A: ${newRemainingAmount} \u062C. \u0645\u0631\u062C\u0639: ${cleanReceipt || "\u0644\u0627 \u064A\u0648\u062C\u062F"}.`;
            await tx.payment.create({
              data: {
                id: paymentId,
                amount: numAmount,
                method: data.method,
                date: paymentDate,
                notes: `[\u0633\u062C\u0644\u062A \u0628\u0648\u0627\u0633\u0637\u0629: ${performedBy}] ${paymentNotes}`.trim(),
                receiptNumber: cleanReceipt || null,
                booking: {
                  connect: { id: authoritativeBookingId }
                }
              }
            });
            let updatedBookingRow = null;
            const paymentUpdateInclude = {
              items: true,
              payments: { orderBy: { createdAt: "desc" } },
              factoryOrders: {
                include: {
                  payments: { orderBy: { createdAt: "desc" } }
                },
                orderBy: { createdAt: "desc" }
              },
              auditLogs: true
            };
            try {
              updatedBookingRow = await tx.booking.update({
                where: { id: authoritativeBookingId },
                data: {
                  paidAmount: newPaidAmount,
                  remainingAmount: newRemainingAmount,
                  version: { increment: 1 },
                  updatedAt: /* @__PURE__ */ new Date()
                },
                include: paymentUpdateInclude
              });
            } catch (updateErr) {
              if (String(updateErr?.message || "").includes("booking_items.")) {
                updatedBookingRow = await tx.booking.update({
                  where: { id: authoritativeBookingId },
                  data: {
                    paidAmount: newPaidAmount,
                    remainingAmount: newRemainingAmount,
                    version: { increment: 1 },
                    updatedAt: /* @__PURE__ */ new Date()
                  },
                  include: {
                    payments: { orderBy: { createdAt: "desc" } },
                    factoryOrders: true,
                    auditLogs: true
                  }
                });
              } else {
                throw updateErr;
              }
            }
            await tx.auditLog.create({
              data: {
                id: auditLogId,
                bookingId: authoritativeBookingId,
                bookingCode: authoritativeBookingCode,
                action: "\u062A\u0633\u062C\u064A\u0644 \u062F\u0641\u0639\u0629 \u0645\u0627\u0644\u064A\u0629",
                performedBy,
                details: auditDetails
              }
            });
            finalPayment = {
              id: paymentId,
              bookingId: authoritativeBookingId,
              amount: numAmount,
              method: data.method,
              date: paymentDate,
              notes: paymentNotes,
              receiptNumber: cleanReceipt,
              recordedBy: performedBy,
              status: "VALID",
              createdAt: now
            };
            finalBooking = {
              id: updatedBookingRow.id,
              bookingCode: updatedBookingRow.bookingCode,
              securityCode: updatedBookingRow.securityCode,
              customerName: updatedBookingRow.customerName,
              customerPhone: updatedBookingRow.customerPhone,
              customerWhatsapp: updatedBookingRow.customerWhatsapp || void 0,
              preferredContact: updatedBookingRow.preferredContact,
              eventName: updatedBookingRow.eventName,
              eventDate: updatedBookingRow.eventDate,
              deliveryTime: updatedBookingRow.deliveryTime,
              deliveryGovernorate: updatedBookingRow.deliveryGovernorate,
              deliveryAddress: updatedBookingRow.deliveryAddress,
              notes: updatedBookingRow.notes || "",
              totalMealsCount: updatedBookingRow.totalMealsCount,
              totalDistributorPrice: updatedBookingRow.totalDistributorPrice,
              totalFactoryPrice: updatedBookingRow.totalFactoryPrice ?? void 0,
              profitMargin: updatedBookingRow.profitMargin ?? void 0,
              paidAmount: updatedBookingRow.paidAmount,
              remainingAmount: updatedBookingRow.remainingAmount,
              status: updatedBookingRow.status,
              statusNotes: updatedBookingRow.statusNotes || "",
              isTest: updatedBookingRow.isTest,
              version: updatedBookingRow.version,
              createdAt: updatedBookingRow.createdAt.toISOString(),
              updatedAt: updatedBookingRow.updatedAt.toISOString(),
              items: (updatedBookingRow.items || dbBooking?.items || []).map((it) => ({
                mealId: it.mealId || it.mealCode,
                mealCode: it.mealCode,
                mealName: it.mealName,
                category: it.category,
                ingredients: it.ingredients,
                quantity: it.quantity,
                drinkOption: it.drinkOption || "standard",
                orientalSweetOption: it.orientalSweetOption || "none",
                baseDistributorPrice: it.baseDistributorPrice,
                unitDistributorPrice: it.unitDistributorPrice,
                totalDistributorPrice: it.totalDistributorPrice,
                baseFactoryPrice: it.baseFactoryPrice ?? void 0,
                unitFactoryPrice: it.unitFactoryPrice ?? void 0,
                totalFactoryPrice: it.totalFactoryPrice ?? void 0
              })),
              payments: (updatedBookingRow.payments || []).map((p) => ({
                id: p.id,
                bookingId: p.bookingId,
                amount: p.amount,
                method: p.method,
                date: p.date,
                notes: p.notes || "",
                receiptNumber: p.receiptNumber || "",
                status: p.notes && p.notes.includes("[\u0645\u0644\u063A\u0627\u0629") ? "CANCELLED" : "VALID",
                createdAt: p.createdAt.toISOString()
              }))
            };
          });
        }
      } catch (err) {
        logServerError(err, "db.addPayment.prisma");
        throw new Error(`\u0641\u0634\u0644 \u062D\u0641\u0638 \u0627\u0644\u062F\u0641\u0639\u0629 \u0641\u064A \u0642\u0627\u0639\u062F\u0629 \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A: ${err?.message || "\u062E\u0637\u0623 \u0641\u064A \u0627\u0644\u0627\u062A\u0635\u0627\u0644 \u0628\u0642\u0627\u0639\u062F\u0629 \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A"}`);
      }
    }
    memoryDB = loadLocalDB();
    const memBooking = memoryDB.bookings.find(
      (b) => b.id === rawIdInput || b.bookingCode === rawIdInput || data.bookingCode && b.bookingCode === data.bookingCode.trim() || data.bookingId && (b.id === data.bookingId.trim() || b.bookingCode === data.bookingId.trim())
    );
    if (!finalBooking && !memBooking) {
      throw new Error(`\u0627\u0644\u062D\u062C\u0632 \u063A\u064A\u0631 \u0645\u0648\u062C\u0648\u062F (\u0627\u0644\u0645\u0639\u0631\u0651\u0641 \u0627\u0644\u0645\u0637\u0644\u0648\u0628: "${rawIdInput}"). \u064A\u0631\u062C\u0649 \u0627\u0644\u062A\u0623\u0643\u062F \u0645\u0646 \u0635\u062D\u0629 \u0631\u0642\u0645 \u0623\u0648 \u0643\u0648\u062F \u0627\u0644\u062D\u062C\u0632.`);
    }
    const targetMemBooking = memBooking || finalBooking;
    const authoritativeId = targetMemBooking.id;
    const authoritativeCode = targetMemBooking.bookingCode;
    if (!finalPayment) {
      const existingPayments = (memoryDB.payments || []).filter(
        (p) => (p.bookingId === authoritativeId || p.bookingId === authoritativeCode) && p.status !== "CANCELLED" && (!p.notes || !p.notes.includes("[\u0645\u0644\u063A\u0627\u0629"))
      );
      const currentPaid = existingPayments.reduce((acc, p) => acc + Number(p.amount), 0);
      const currentRemaining = Math.max(0, targetMemBooking.totalDistributorPrice - currentPaid);
      if (numAmount > currentRemaining && !data.allowOverpayment) {
        throw new Error(`\u0642\u064A\u0645\u0629 \u0627\u0644\u062F\u0641\u0639\u0629 (${numAmount.toLocaleString("ar-EG")} \u062C) \u062A\u062A\u062C\u0627\u0648\u0632 \u0627\u0644\u0645\u0628\u0644\u063A \u0627\u0644\u0645\u062A\u0628\u0642\u064A \u0639\u0644\u0649 \u0627\u0644\u0639\u0645\u064A\u0644 (${currentRemaining.toLocaleString("ar-EG")} \u062C). \u0625\u0630\u0627 \u0643\u0627\u0646\u062A \u062F\u0641\u0639\u0629 \u062A\u0633\u0648\u064A\u0629 \u062E\u0627\u0635\u0629 \u0623\u0648 \u0632\u064A\u0627\u062F\u0629 \u0645\u0642\u0635\u0648\u062F\u0629\u060C \u064A\u0631\u062C\u0649 \u062A\u0641\u0639\u064A\u0644 \u062E\u064A\u0627\u0631 "\u0633\u0645\u0627\u062D \u0628\u0645\u0628\u0644\u063A \u062A\u0633\u0648\u064A\u0629 \u0632\u0627\u0626\u062F".`);
      }
      if (cleanReceipt) {
        const duplicate = existingPayments.find((p) => p.receiptNumber && p.receiptNumber.trim() === cleanReceipt);
        if (duplicate) {
          throw new Error(`\u064A\u0648\u062C\u062F \u0628\u0627\u0644\u0641\u0639\u0644 \u062F\u0641\u0639\u0629 \u0645\u0633\u062C\u0644\u0629 \u0628\u0646\u0641\u0633 \u0631\u0642\u0645 \u0627\u0644\u0625\u064A\u0635\u0627\u0644 / \u0627\u0644\u0645\u0631\u062C\u0639 (${cleanReceipt}) \u0628\u0642\u064A\u0645\u0629 ${duplicate.amount} \u062C \u0644\u0647\u0630\u0627 \u0627\u0644\u062D\u062C\u0632.`);
        }
      }
      const newPaidAmount = currentPaid + numAmount;
      const newRemainingAmount = Math.max(0, targetMemBooking.totalDistributorPrice - newPaidAmount);
      finalPayment = {
        id: paymentId,
        bookingId: authoritativeId,
        amount: numAmount,
        method: data.method,
        date: paymentDate,
        notes: paymentNotes,
        receiptNumber: cleanReceipt,
        recordedBy: performedBy,
        status: "VALID",
        createdAt: now
      };
      finalBooking = {
        ...targetMemBooking,
        paidAmount: newPaidAmount,
        remainingAmount: newRemainingAmount,
        version: targetMemBooking.version + 1,
        updatedAt: now,
        payments: [finalPayment, ...existingPayments]
      };
    }
    if (!finalBooking || !finalPayment) {
      throw new Error("\u0641\u0634\u0644 \u0625\u062A\u0645\u0627\u0645 \u062A\u0633\u062C\u064A\u0644 \u0627\u0644\u062F\u0641\u0639\u0629 \u0641\u064A \u0642\u0627\u0639\u062F\u0629 \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A \u0623\u0648 \u0627\u0644\u062A\u062E\u0632\u064A\u0646 \u0627\u0644\u062F\u0627\u0626\u0645");
    }
    const memBookingIdx = memoryDB.bookings.findIndex((b) => b.id === authoritativeId || b.bookingCode === authoritativeCode);
    if (memBookingIdx !== -1) {
      memoryDB.bookings[memBookingIdx].paidAmount = finalBooking.paidAmount;
      memoryDB.bookings[memBookingIdx].remainingAmount = finalBooking.remainingAmount;
      memoryDB.bookings[memBookingIdx].version = finalBooking.version;
      memoryDB.bookings[memBookingIdx].updatedAt = now;
    }
    if (!memoryDB.payments.some((p) => p.id === finalPayment.id)) {
      memoryDB.payments.unshift(finalPayment);
    }
    memoryDB.auditLogs.unshift({
      id: auditLogId,
      bookingId: authoritativeId,
      bookingCode: authoritativeCode,
      action: "\u062A\u0633\u062C\u064A\u0644 \u062F\u0641\u0639\u0629 \u0645\u0627\u0644\u064A\u0629",
      performedBy,
      details: `\u062A\u0645 \u062A\u0633\u062C\u064A\u0644 \u062F\u0641\u0639\u0629 \u0628\u0642\u064A\u0645\u0629 ${numAmount} \u062C.\u0645 \u0628\u0637\u0631\u064A\u0642\u0629 (${data.method}) \u0644\u0644\u062D\u062C\u0632 ${authoritativeCode}. \u0627\u0644\u0645\u0633\u062F\u062F \u0627\u0644\u062C\u062F\u064A\u062F: ${finalBooking.paidAmount} \u062C\u060C \u0627\u0644\u0645\u062A\u0628\u0642\u064A: ${finalBooking.remainingAmount} \u062C. \u0645\u0631\u062C\u0639: ${cleanReceipt || "\u0644\u0627 \u064A\u0648\u062C\u062F"}.`,
      timestamp: now
    });
    saveLocalDB(memoryDB);
    return {
      payment: finalPayment,
      booking: finalBooking
    };
  },
  async cancelPayment(paymentId, reason, performedBy = "\u0627\u0644\u0625\u062F\u0627\u0631\u0629") {
    if (!reason || !reason.trim()) {
      throw new Error("\u064A\u0631\u062C\u0649 \u062A\u062D\u062F\u064A\u062F \u0633\u0628\u0628 \u0625\u0644\u063A\u0627\u0621 \u0623\u0648 \u0639\u0643\u0633 \u0627\u0644\u062F\u0641\u0639\u0629 \u0627\u0644\u0645\u0627\u0644\u064A\u0629 \u0644\u062A\u0648\u062B\u064A\u0642\u0647\u0627 \u0641\u064A \u0633\u062C\u0644 \u0627\u0644\u062A\u062F\u0642\u064A\u0642");
    }
    const cleanPaymentId = (paymentId || "").trim();
    if (!cleanPaymentId) {
      throw new Error("\u0645\u0639\u0631\u0641 \u0627\u0644\u062F\u0641\u0639\u0629 \u0627\u0644\u0645\u0627\u0644\u064A\u0629 \u0645\u0637\u0644\u0648\u0628");
    }
    let payment = null;
    if (databaseUrl) {
      try {
        const client = getPrismaClient();
        if (client) {
          const dbPayment = await client.payment.findUnique({
            where: { id: cleanPaymentId }
          });
          if (dbPayment) {
            payment = {
              id: dbPayment.id,
              bookingId: dbPayment.bookingId,
              amount: dbPayment.amount,
              method: dbPayment.method,
              date: dbPayment.date,
              notes: dbPayment.notes || "",
              receiptNumber: dbPayment.receiptNumber || "",
              status: dbPayment.notes && dbPayment.notes.includes("[\u0645\u0644\u063A\u0627\u0629") ? "CANCELLED" : "VALID",
              createdAt: dbPayment.createdAt.toISOString()
            };
          }
        }
      } catch (err) {
        logServerError(err, "db.cancelPayment.findPayment.prisma");
      }
    }
    if (!payment) {
      memoryDB = loadLocalDB();
      const p = memoryDB.payments.find((item) => item.id === cleanPaymentId);
      if (p) payment = p;
    }
    if (!payment) {
      throw new Error(`\u0627\u0644\u062F\u0641\u0639\u0629 \u0627\u0644\u0645\u0627\u0644\u064A\u0629 \u063A\u064A\u0631 \u0645\u0648\u062C\u0648\u062F\u0629 (\u0627\u0644\u0645\u0639\u0631\u0651\u0641: ${cleanPaymentId})`);
    }
    if (payment.status === "CANCELLED" || payment.notes && payment.notes.includes("[\u0645\u0644\u063A\u0627\u0629")) {
      throw new Error("\u0647\u0630\u0647 \u0627\u0644\u062F\u0641\u0639\u0629 \u0645\u0644\u063A\u0627\u0629 \u0628\u0627\u0644\u0641\u0639\u0644 \u0645\u0633\u0628\u0642\u0627\u064B");
    }
    const booking = await this.getBookingById(payment.bookingId);
    if (!booking) {
      throw new Error(`\u0627\u0644\u062D\u062C\u0632 \u0627\u0644\u0645\u0631\u062A\u0628\u0637 \u0628\u0647\u0630\u0647 \u0627\u0644\u062F\u0641\u0639\u0629 \u063A\u064A\u0631 \u0645\u0648\u062C\u0648\u062F (\u0645\u0639\u0631\u0651\u0641 \u0627\u0644\u062D\u062C\u0632: ${payment.bookingId})`);
    }
    const now = (/* @__PURE__ */ new Date()).toISOString();
    const updatedNotes = `${payment.notes || ""} [\u0645\u0644\u063A\u0627\u0629 \u0628\u0648\u0627\u0633\u0637\u0629 ${performedBy} \u0641\u064A ${(/* @__PURE__ */ new Date()).toLocaleString("ar-EG")} - \u0633\u0628\u0628: ${reason.trim()}]`.trim();
    const auditLogId = `log-${Date.now()}-${Math.floor(Math.random() * 1e3)}`;
    const remainingPayments = (booking.payments || []).filter((p) => p.id !== payment.id && p.status !== "CANCELLED");
    const newPaidAmount = remainingPayments.reduce((acc, p) => acc + Number(p.amount), 0);
    const newRemainingAmount = Math.max(0, booking.totalDistributorPrice - newPaidAmount);
    const cancelDetails = `\u062A\u0645 \u0625\u0644\u063A\u0627\u0621 \u0627\u0644\u062F\u0641\u0639\u0629 \u0628\u0642\u064A\u0645\u0629 ${payment.amount} \u062C.\u0645 \u0644\u0644\u062D\u062C\u0632 ${booking.bookingCode}. \u0627\u0644\u0633\u0628\u0628: ${reason.trim()}. \u0627\u0644\u0631\u0635\u064A\u062F \u0627\u0644\u0645\u0633\u062F\u062F \u0627\u0644\u062C\u062F\u064A\u062F: ${newPaidAmount} \u062C\u060C \u0648\u0627\u0644\u0645\u062A\u0628\u0642\u064A: ${newRemainingAmount} \u062C.`;
    if (databaseUrl) {
      try {
        const client = getPrismaClient();
        if (client) {
          await client.$transaction(async (tx) => {
            await tx.payment.update({
              where: { id: payment.id },
              data: { notes: updatedNotes }
            });
            await tx.booking.update({
              where: { id: booking.id },
              data: {
                paidAmount: newPaidAmount,
                remainingAmount: newRemainingAmount,
                version: { increment: 1 },
                updatedAt: /* @__PURE__ */ new Date()
              },
              select: { id: true }
            });
            await tx.auditLog.create({
              data: {
                id: auditLogId,
                bookingId: booking.id,
                bookingCode: booking.bookingCode,
                action: "\u0625\u0644\u063A\u0627\u0621 \u0648\u0639\u0643\u0633 \u062F\u0641\u0639\u0629 \u0645\u0627\u0644\u064A\u0629",
                performedBy,
                details: cancelDetails
              }
            });
          });
        }
      } catch (err) {
        logServerError(err, "db.cancelPayment.prisma");
        throw new Error(`\u0641\u0634\u0644 \u0625\u0644\u063A\u0627\u0621 \u0648\u0639\u0643\u0633 \u0627\u0644\u062F\u0641\u0639\u0629 \u0641\u064A \u0642\u0627\u0639\u062F\u0629 \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A: ${err?.message || "\u062E\u0637\u0623 \u0641\u064A \u0627\u0644\u0627\u062A\u0635\u0627\u0644 \u0628\u0642\u0627\u0639\u062F\u0629 \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A"}`);
      }
    }
    memoryDB = loadLocalDB();
    const memPayment = memoryDB.payments.find((p) => p.id === payment.id);
    if (memPayment) {
      memPayment.status = "CANCELLED";
      memPayment.cancelledBy = performedBy;
      memPayment.cancelledAt = now;
      memPayment.cancelReason = reason.trim();
      memPayment.notes = updatedNotes;
    }
    const memBooking = memoryDB.bookings.find((b) => b.id === booking.id);
    if (memBooking) {
      memBooking.paidAmount = newPaidAmount;
      memBooking.remainingAmount = newRemainingAmount;
      memBooking.version += 1;
      memBooking.updatedAt = now;
    }
    memoryDB.auditLogs.unshift({
      id: auditLogId,
      bookingId: booking.id,
      bookingCode: booking.bookingCode,
      action: "\u0625\u0644\u063A\u0627\u0621 \u0648\u0639\u0643\u0633 \u062F\u0641\u0639\u0629 \u0645\u0627\u0644\u064A\u0629",
      performedBy,
      details: cancelDetails,
      timestamp: now
    });
    saveLocalDB(memoryDB);
    const freshBooking = await this.getBookingByPrimaryId(booking.id) || await this.getBookingById(booking.id);
    return {
      success: true,
      payment: {
        ...payment,
        status: "CANCELLED",
        cancelledBy: performedBy,
        cancelledAt: now,
        cancelReason: reason.trim(),
        notes: updatedNotes
      },
      booking: freshBooking || {
        ...booking,
        paidAmount: newPaidAmount,
        remainingAmount: newRemainingAmount
      }
    };
  },
  async updateBookingStatus(id, newStatus, performedBy = "\u0627\u0644\u0625\u062F\u0627\u0631\u0629", statusNotes) {
    const allowedStatuses = [
      "INITIAL",
      "PENDING_CONFIRMATION",
      "CONFIRMED",
      "IN_PRODUCTION",
      "READY_FOR_DELIVERY",
      "DELIVERED",
      "CANCELLED"
    ];
    if (!allowedStatuses.includes(newStatus)) {
      throw new Error(`\u062D\u0627\u0644\u0629 \u0627\u0644\u062D\u062C\u0632 \u063A\u064A\u0631 \u0635\u0627\u0644\u062D\u0629: ${newStatus}`);
    }
    const cleanId = (id || "").trim();
    if (!cleanId) {
      throw new Error("\u064A\u0631\u062C\u0649 \u062A\u062D\u062F\u064A\u062F \u0645\u0639\u0631\u0641 \u0627\u0644\u062D\u062C\u0632 \u0623\u0648 \u0643\u0648\u062F \u0627\u0644\u062D\u062C\u0632");
    }
    const booking = await this.resolveBookingAnyIdentifier(cleanId);
    if (!booking) {
      throw new Error(`\u062A\u0639\u0630\u0631 \u0627\u0644\u0639\u062B\u0648\u0631 \u0639\u0644\u0649 \u0633\u062C\u0644 \u0627\u0644\u062D\u062C\u0632 \u0641\u064A \u0642\u0627\u0639\u062F\u0629 \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A (\u0627\u0644\u0645\u0639\u0631\u0651\u0641 \u0623\u0648 \u0627\u0644\u0643\u0648\u062F: "${cleanId}")`);
    }
    if (newStatus === "CONFIRMED" && booking.totalMealsCount < 50) {
      throw new Error(`\u0627\u0644\u062D\u062F \u0627\u0644\u0623\u062F\u0646\u0649 \u0644\u0644\u0637\u0644\u0628 50 \u0648\u062C\u0628\u0629. \u0644\u0627 \u064A\u0645\u0643\u0646 \u062A\u0623\u0643\u064A\u062F \u062D\u062C\u0632 \u064A\u0642\u0644 \u0625\u062C\u0645\u0627\u0644\u064A \u0648\u062C\u0628\u0627\u062A\u0647 \u0639\u0646 50 \u0648\u062C\u0628\u0629 (\u0627\u0644\u0639\u062F\u062F \u0627\u0644\u062D\u0627\u0644\u064A: ${booking.totalMealsCount} \u0648\u062C\u0628\u0629).`);
    }
    const prevStatus = booking.status;
    const newVersion = booking.version + 1;
    const now = (/* @__PURE__ */ new Date()).toISOString();
    const noteText = statusNotes && statusNotes.trim() ? statusNotes.trim() : `\u062A\u0645 \u062A\u063A\u064A\u064A\u0631 \u0627\u0644\u062D\u0627\u0644\u0629 \u0645\u0646 (${prevStatus}) \u0625\u0644\u0649 (${newStatus}) \u0628\u0648\u0627\u0633\u0637\u0629 (${performedBy}) \u0641\u064A ${(/* @__PURE__ */ new Date()).toLocaleString("ar-EG")}.`;
    const updatedBooking = {
      ...booking,
      status: newStatus,
      statusNotes: noteText,
      version: newVersion,
      updatedAt: now
    };
    memoryDB = loadLocalDB();
    const memIdx = memoryDB.bookings.findIndex((b) => b.id === booking.id || b.bookingCode === booking.bookingCode);
    if (memIdx !== -1) {
      memoryDB.bookings[memIdx] = updatedBooking;
    } else {
      memoryDB.bookings.unshift(updatedBooking);
    }
    if (newStatus === "CANCELLED") {
      const activeOrders = (memoryDB.factoryOrders || []).filter(
        (fo) => (fo.bookingId === booking.id || fo.bookingCode === booking.bookingCode) && fo.status !== "CANCELLED" && fo.status !== "COMPLETED"
      );
      for (const fo of activeOrders) {
        fo.status = "CANCELLED";
        fo.updatedAt = now;
      }
    }
    saveLocalDB(memoryDB);
    if (databaseUrl) {
      try {
        const client = getPrismaClient();
        if (client) {
          await client.booking.update({
            where: { id: booking.id },
            data: {
              status: newStatus,
              statusNotes: noteText,
              version: newVersion,
              updatedAt: /* @__PURE__ */ new Date()
            },
            select: { id: true }
          });
          if (newStatus === "CANCELLED") {
            await client.factoryOrder.updateMany({
              where: {
                bookingId: booking.id,
                status: { notIn: ["CANCELLED", "COMPLETED"] }
              },
              data: {
                status: "CANCELLED",
                updatedAt: /* @__PURE__ */ new Date()
              }
            }).catch(() => {
            });
          }
        }
      } catch (err) {
        logServerError(err, "db.updateBookingStatus.prisma");
      }
    }
    await this.addAuditLog({
      bookingId: booking.id,
      bookingCode: booking.bookingCode,
      action: "\u062A\u063A\u064A\u064A\u0631 \u062D\u0627\u0644\u0629 \u0627\u0644\u062D\u062C\u0632",
      performedBy,
      details: `\u0642\u0627\u0645 \u0627\u0644\u0625\u062F\u0627\u0631\u064A (${performedBy}) \u0628\u062A\u063A\u064A\u064A\u0631 \u062D\u0627\u0644\u0629 \u0627\u0644\u062D\u062C\u0632 ${booking.bookingCode} \u0645\u0646 (${prevStatus}) \u0625\u0644\u0649 (${newStatus}). \u0645\u0644\u0627\u062D\u0638\u0627\u062A: ${noteText}.`
    });
    return updatedBooking;
  },
  async getFactoryOrderPreview(bookingId) {
    const booking = await this.getBookingById(bookingId);
    if (!booking) {
      throw new Error("\u0627\u0644\u062D\u062C\u0632 \u063A\u064A\u0631 \u0645\u0648\u062C\u0648\u062F \u0644\u062D\u0633\u0627\u0628 \u0645\u0639\u0627\u064A\u0646\u0629 \u0623\u0645\u0631 \u0627\u0644\u0645\u0635\u0646\u0639");
    }
    const meals = await this.getMeals(true);
    const mealsMap = new Map(meals.map((m) => [m.code, m]));
    let totalFactoryCost = 0;
    const previewItems = booking.items.map((item) => {
      const meal = mealsMap.get(item.mealCode);
      const baseFactPrice = meal?.factoryPrice ?? item.baseFactoryPrice ?? 0;
      const hasJuice = meal ? meal.hasJuice : true;
      let sweetDelta = 0;
      let sweetLabel = "\u0628\u062F\u0648\u0646 \u0642\u0637\u0639\u0629 \u0634\u0631\u0642\u064A";
      const sweetOpt = item.orientalSweetOption || "none";
      if (sweetOpt === "add_with_juice") {
        sweetDelta = 10;
        sweetLabel = "\u0625\u0636\u0627\u0641\u0629 \u0642\u0637\u0639\u0629 \u0634\u0631\u0642\u064A \u0645\u0639 \u0627\u0644\u0639\u0635\u064A\u0631 (+10 \u062C \u0644\u0644\u0645\u0635\u0646\u0639)";
      } else if (sweetOpt === "replace_juice") {
        sweetDelta = 5;
        sweetLabel = "\u0627\u0633\u062A\u0628\u062F\u0627\u0644 \u0627\u0644\u0639\u0635\u064A\u0631 \u0628\u0642\u0637\u0639\u0629 \u0634\u0631\u0642\u064A (+5 \u062C \u0644\u0644\u0645\u0635\u0646\u0639)";
      }
      let factoryDrinkDelta = 0;
      let drinkLabel = "\u0639\u0635\u064A\u0631 \u062C\u0647\u064A\u0646\u0629 \u0627\u0644\u0642\u064A\u0627\u0633\u064A";
      let specialInstructions = "\u0639\u0635\u064A\u0631 \u062C\u0647\u064A\u0646\u0629 \u0627\u0644\u0642\u064A\u0627\u0633\u064A";
      if (sweetOpt === "replace_juice") {
        drinkLabel = "\u0627\u0644\u0639\u0635\u064A\u0631 \u0645\u0633\u062A\u0628\u062F\u0644 \u0628\u0642\u0637\u0639\u0629 \u0634\u0631\u0642\u064A";
        specialInstructions = "\u0627\u0633\u062A\u0628\u062F\u0627\u0644 \u0627\u0644\u0639\u0635\u064A\u0631 \u0628\u0642\u0637\u0639\u0629 \u0634\u0631\u0642\u064A \u062D\u0644\u0648\u064A\u0627\u062A";
      } else if (hasJuice) {
        if (item.drinkOption === "pepsi") {
          factoryDrinkDelta = FACTORY_PEPSI_ACCOUNTING.netAdjustment;
          drinkLabel = "\u0627\u0633\u062A\u0628\u062F\u0627\u0644 \u0627\u0644\u0639\u0635\u064A\u0631 \u0628\u0643\u0627\u0646\u0632";
          specialInstructions = "\u0627\u0633\u062A\u0628\u062F\u0627\u0644 \u0627\u0644\u0639\u0635\u064A\u0631 \u0628\u0643\u0627\u0646\u0632";
        } else if (item.drinkOption === "no_juice") {
          factoryDrinkDelta = -FACTORY_PEPSI_ACCOUNTING.totalJuiceDeduction;
          drinkLabel = "\u0628\u062F\u0648\u0646 \u0639\u0635\u064A\u0631";
          specialInstructions = "\u0628\u062F\u0648\u0646 \u0639\u0635\u064A\u0631";
        } else {
          drinkLabel = "\u0639\u0635\u064A\u0631 \u062C\u0647\u064A\u0646\u0629 \u0627\u0644\u0642\u064A\u0627\u0633\u064A";
          specialInstructions = "\u0639\u0635\u064A\u0631 \u062C\u0647\u064A\u0646\u0629 \u0627\u0644\u0642\u064A\u0627\u0633\u064A";
        }
      } else {
        drinkLabel = "\u0628\u062F\u0648\u0646 \u0639\u0635\u064A\u0631 (\u0623\u0635\u0644\u064A\u0629)";
        specialInstructions = "\u0648\u062C\u0628\u0629 \u0623\u0635\u0644\u064A\u0629 \u0628\u062F\u0648\u0646 \u0639\u0635\u064A\u0631";
      }
      const unitFactPrice = Math.max(0, baseFactPrice + factoryDrinkDelta + sweetDelta);
      const totalFactItemPrice = unitFactPrice * item.quantity;
      totalFactoryCost += totalFactItemPrice;
      return {
        mealCode: item.mealCode,
        mealName: meal?.name || item.mealName,
        quantity: item.quantity,
        drinkOption: item.drinkOption,
        drinkLabel,
        orientalSweetOption: sweetOpt,
        orientalSweetLabel: sweetLabel,
        orientalSweetFactoryAdjustment: sweetDelta,
        ingredients: meal?.ingredients || item.ingredients,
        baseFactoryPrice: baseFactPrice,
        factoryDrinkAdjustment: factoryDrinkDelta,
        unitFactoryPrice: unitFactPrice,
        totalFactoryPrice: totalFactItemPrice,
        specialInstructions
      };
    });
    const existingOrders = (booking.factoryOrders || []).concat(
      memoryDB.factoryOrders.filter((fo) => fo.bookingId === booking.id)
    );
    const uniqueExisting = Array.from(new Map(existingOrders.map((o) => [o.orderNumber, o])).values());
    return {
      bookingId: booking.id,
      bookingCode: booking.bookingCode,
      eventName: booking.eventName,
      eventDate: booking.eventDate,
      deliveryTime: booking.deliveryTime,
      deliveryLocation: `${booking.deliveryGovernorate} - ${booking.deliveryAddress}`,
      totalMealsCount: booking.totalMealsCount,
      totalFactoryCost,
      items: previewItems,
      existingOrdersCount: uniqueExisting.length,
      existingOrders: uniqueExisting,
      packagingNotes: (booking.notes || "").trim()
    };
  },
  async createFactoryOrder(bookingId, performedBy = "\u0627\u0644\u0625\u062F\u0627\u0631\u0629", options) {
    const cleanId = (bookingId || "").trim();
    if (!cleanId) {
      throw new Error("\u064A\u0631\u062C\u0649 \u062A\u062D\u062F\u064A\u062F \u0627\u0644\u0645\u0639\u0631\u0641 \u0627\u0644\u0623\u0633\u0627\u0633\u064A \u0644\u0644\u062D\u062C\u0632 (bookingId) \u0644\u0625\u0635\u062F\u0627\u0631 \u0623\u0645\u0631 \u0627\u0644\u0645\u0635\u0646\u0639");
    }
    const booking = await this.getBookingByPrimaryId(cleanId) || await this.getBookingById(cleanId);
    if (!booking) {
      throw new Error("\u0627\u0644\u062D\u062C\u0632 \u063A\u064A\u0631 \u0645\u0648\u062C\u0648\u062F \u0644\u0625\u0635\u062F\u0627\u0631 \u0623\u0645\u0631 \u0627\u0644\u0645\u0635\u0646\u0639");
    }
    if (booking.totalMealsCount < 50) {
      throw new Error(`\u0644\u0627 \u064A\u0645\u0643\u0646 \u0625\u0635\u062F\u0627\u0631 \u0623\u0645\u0631 \u062A\u0634\u063A\u064A\u0644 \u0644\u0644\u0645\u0635\u0646\u0639 \u0644\u062D\u062C\u0632 \u064A\u0642\u0644 \u0625\u062C\u0645\u0627\u0644\u064A \u0648\u062C\u0628\u0627\u062A\u0647 \u0639\u0646 50 \u0648\u062C\u0628\u0629 (\u0627\u0644\u0639\u062F\u062F \u0627\u0644\u062D\u0627\u0644\u064A: ${booking.totalMealsCount} \u0648\u062C\u0628\u0629). \u064A\u0631\u062C\u0649 \u0645\u0631\u0627\u062C\u0639\u0629 \u0648\u062A\u0639\u062F\u064A\u0644 \u0643\u0645\u064A\u0627\u062A \u0627\u0644\u062D\u062C\u0632 \u0625\u0644\u0649 50 \u0648\u062C\u0628\u0629 \u0641\u0623\u0643\u062B\u0631 \u0623\u0648\u0644\u0627\u064B.`);
    }
    memoryDB = loadLocalDB();
    const existingOrders = (booking.factoryOrders || []).concat(
      memoryDB.factoryOrders.filter((fo) => fo.bookingId === booking.id)
    );
    const uniqueExisting = Array.from(new Map(existingOrders.map((o) => [o.orderNumber, o])).values());
    if (uniqueExisting.length > 0 && !options?.forceNewVersion) {
      const latest = uniqueExisting[uniqueExisting.length - 1];
      throw new Error(`\u064A\u0648\u062C\u062F \u0628\u0627\u0644\u0641\u0639\u0644 \u0623\u0645\u0631 \u0645\u0635\u0646\u0639 \u0635\u0627\u062F\u0631 \u0644\u0647\u0630\u0627 \u0627\u0644\u062D\u062C\u0632 (${latest.orderNumber} - \u0627\u0644\u0625\u0635\u062F\u0627\u0631 v${latest.version}). \u0625\u0630\u0627 \u062A\u0645 \u062A\u0639\u062F\u064A\u0644 \u0627\u0644\u062D\u062C\u0632 \u0648\u062A\u0631\u064A\u062F \u0625\u0635\u062F\u0627\u0631 \u0646\u0633\u062E\u0629 \u0639\u0645\u0644 \u062C\u062F\u064A\u062F\u0629 \u0644\u0644\u0645\u0635\u0646\u0639\u060C \u064A\u0631\u062C\u0649 \u062A\u0623\u0643\u064A\u062F \u062E\u064A\u0627\u0631 "\u0625\u0635\u062F\u0627\u0631 \u0646\u0633\u062E\u0629 \u0639\u0645\u0644 \u062C\u062F\u064A\u062F\u0629".`);
    }
    const pgOrderNumbers = /* @__PURE__ */ new Set();
    if (databaseUrl) {
      try {
        const client = getPrismaClient();
        if (client) {
          const existingPgOrders = await client.factoryOrder.findMany({ select: { orderNumber: true } });
          for (const row of existingPgOrders) {
            if (row.orderNumber) pgOrderNumbers.add(row.orderNumber);
          }
        }
      } catch {
      }
    }
    const version = options?.targetVersion !== void 0 ? options.targetVersion : uniqueExisting.length + 1;
    memoryDB.factoryOrderCounter = Math.max(memoryDB.factoryOrderCounter || 100, 100);
    do {
      memoryDB.factoryOrderCounter += 1;
    } while (pgOrderNumbers.has(`FO-2026-${String(memoryDB.factoryOrderCounter).padStart(3, "0")}`) || memoryDB.factoryOrders.some((o) => o.orderNumber === `FO-2026-${String(memoryDB.factoryOrderCounter).padStart(3, "0")}`) || memoryDB.factoryPayments.some((p) => p.factoryOrderNumber === `FO-2026-${String(memoryDB.factoryOrderCounter).padStart(3, "0")}`));
    const orderNumber = `FO-2026-${String(memoryDB.factoryOrderCounter).padStart(3, "0")}`;
    const preview = await this.getFactoryOrderPreview(bookingId);
    const factoryOrder = {
      id: `fo-${Date.now()}-${Math.floor(Math.random() * 1e3)}`,
      orderNumber,
      bookingId: booking.id,
      bookingCode: booking.bookingCode,
      version,
      status: "READY_TO_SEND",
      eventDate: booking.eventDate,
      deliveryTime: booking.deliveryTime,
      deliveryLocation: preview.deliveryLocation,
      factoryCostTotal: preview.totalFactoryCost,
      paidToFactoryAmount: 0,
      remainingToFactoryAmount: preview.totalFactoryCost,
      paymentStatus: "UNPAID",
      payments: [],
      items: preview.items,
      packagingNotes: preview.packagingNotes,
      createdAt: (/* @__PURE__ */ new Date()).toISOString(),
      updatedAt: (/* @__PURE__ */ new Date()).toISOString()
    };
    if (databaseUrl) {
      try {
        const client = getPrismaClient();
        if (client) {
          await ensureColumnsReady(client).catch(() => {
          });
          await client.factoryOrder.create({
            data: {
              id: factoryOrder.id,
              orderNumber: factoryOrder.orderNumber,
              bookingId: factoryOrder.bookingId,
              bookingCode: factoryOrder.bookingCode,
              version: factoryOrder.version,
              status: factoryOrder.status,
              eventDate: factoryOrder.eventDate,
              deliveryTime: factoryOrder.deliveryTime,
              deliveryLocation: factoryOrder.deliveryLocation,
              itemsJson: JSON.stringify(factoryOrder.items),
              packagingNotes: factoryOrder.packagingNotes,
              factoryCostTotal: factoryOrder.factoryCostTotal,
              paidAmount: 0,
              remainingAmount: factoryOrder.remainingToFactoryAmount,
              paymentStatus: "UNPAID"
            }
          });
          if (!options?.preserveBookingStatus) {
            await client.booking.update({
              where: { id: booking.id },
              data: {
                status: "IN_PRODUCTION",
                statusNotes: `\u062A\u0645 \u062A\u062D\u0648\u064A\u0644 \u0627\u0644\u062D\u062C\u0632 \u0644\u0644\u0645\u0635\u0646\u0639 \u0648\u0625\u0635\u062F\u0627\u0631 \u0623\u0645\u0631 \u0627\u0644\u062A\u0634\u063A\u064A\u0644 ${orderNumber} (\u0627\u0644\u0625\u0635\u062F\u0627\u0631 v${version})`,
                updatedAt: /* @__PURE__ */ new Date()
              },
              select: { id: true }
            });
          }
        }
      } catch (err) {
        logServerError(err, "db.createFactoryOrder.prisma");
        throw new Error(`\u0641\u0634\u0644 \u062D\u0641\u0638 \u0623\u0645\u0631 \u0627\u0644\u0645\u0635\u0646\u0639 \u0641\u064A \u0642\u0627\u0639\u062F\u0629 \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A: ${err?.message || "\u062E\u0637\u0623 \u0641\u064A \u0627\u0644\u0627\u062A\u0635\u0627\u0644 \u0628\u0642\u0627\u0639\u062F\u0629 \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A"}`);
      }
    }
    memoryDB.factoryOrders.unshift(factoryOrder);
    const memBooking = memoryDB.bookings.find((b) => b.id === booking.id);
    if (memBooking && !options?.preserveBookingStatus) {
      memBooking.status = "IN_PRODUCTION";
      memBooking.statusNotes = `\u062A\u0645 \u0625\u0635\u062F\u0627\u0631 \u0623\u0645\u0631 \u062A\u0634\u063A\u064A\u0644 \u0627\u0644\u0645\u0635\u0646\u0639 \u0631\u0642\u0645 ${orderNumber} (\u0627\u0644\u0625\u0635\u062F\u0627\u0631 v${version})`;
      memBooking.updatedAt = (/* @__PURE__ */ new Date()).toISOString();
    }
    const pepsiAdjustedItems = preview.items.filter(
      (it) => it.drinkOption === "pepsi" && (it.factoryDrinkAdjustment ?? 0) === FACTORY_PEPSI_ACCOUNTING.netAdjustment
    );
    const pepsiQty = pepsiAdjustedItems.reduce((acc, it) => acc + it.quantity, 0);
    const pepsiAuditNote = pepsiQty > 0 ? ` [\u062A\u0645 \u062A\u0637\u0628\u064A\u0642 \u0645\u0639\u0627\u062F\u0644\u0629 \u0627\u0633\u062A\u0628\u062F\u0627\u0644 \u0627\u0644\u0639\u0635\u064A\u0631 \u0628\u0643\u0627\u0646\u0632 \u0644\u0644\u0645\u0635\u0646\u0639: -${FACTORY_PEPSI_ACCOUNTING.juiceCostDeduction} \u062C \u0639\u0635\u064A\u0631 -${FACTORY_PEPSI_ACCOUNTING.packageCostDeduction} \u062C \u0639\u0628\u0648\u0629 +${FACTORY_PEPSI_ACCOUNTING.pepsiCostAddition} \u062C \u0643\u0627\u0646\u0632 = +${FACTORY_PEPSI_ACCOUNTING.netAdjustment} \u062C \u0639\u0644\u0649 ${pepsiQty} \u0648\u062C\u0628\u0629]` : "";
    const auditText = options?.customAuditDetails ? options.customAuditDetails : `\u062A\u0645 \u0625\u0635\u062F\u0627\u0631 \u0623\u0645\u0631 \u062A\u0634\u063A\u064A\u0644 \u0627\u0644\u0645\u0635\u0646\u0639 ${orderNumber} (\u0627\u0644\u0625\u0635\u062F\u0627\u0631 v${version}) \u0628\u0625\u062C\u0645\u0627\u0644\u064A ${booking.totalMealsCount} \u0648\u062C\u0628\u0629 \u0648\u062A\u0643\u0644\u0641\u0629 \u0645\u0635\u0646\u0639 ${preview.totalFactoryCost} \u062C (\u062E\u0627\u0644\u064D \u062A\u0645\u0627\u0645\u0627\u064B \u0645\u0646 \u0647\u0648\u0627\u0645\u0634 \u0631\u0628\u062D \u0627\u0644\u0645\u0648\u0632\u0639).${pepsiAuditNote}`;
    this.addAuditLog({
      bookingId: booking.id,
      bookingCode: booking.bookingCode,
      action: "\u0625\u0635\u062F\u0627\u0631 \u0623\u0645\u0631 \u062A\u0634\u063A\u064A\u0644 \u0627\u0644\u0645\u0635\u0646\u0639",
      performedBy,
      details: auditText
    });
    saveLocalDB(memoryDB);
    return factoryOrder;
  },
  async getFactoryOrders() {
    if (databaseUrl) {
      try {
        const client = getPrismaClient();
        if (client) {
          let dbOrders = [];
          try {
            dbOrders = await client.factoryOrder.findMany({
              include: {
                payments: {
                  orderBy: { createdAt: "desc" }
                }
              },
              orderBy: { createdAt: "desc" }
            });
          } catch (queryErr) {
            if (isSchemaMismatchError(queryErr)) {
              await ensureColumnsReady(client).catch(() => {
              });
              dbOrders = await client.factoryOrder.findMany({
                include: {
                  payments: {
                    orderBy: { createdAt: "desc" }
                  }
                },
                orderBy: { createdAt: "desc" }
              });
            } else {
              throw queryErr;
            }
          }
          if (dbOrders && dbOrders.length > 0) {
            return dbOrders.map((fo) => hydrateFactoryOrderFinancials(fo));
          }
        }
      } catch (err) {
        logServerError(err, "db.getFactoryOrders.prisma");
      }
    }
    memoryDB = loadLocalDB();
    if (!memoryDB.factoryPayments) memoryDB.factoryPayments = [];
    return memoryDB.factoryOrders.map((fo) => {
      const paymentsList = memoryDB.factoryPayments.filter(
        (p) => p.factoryOrderId ? p.factoryOrderId === fo.id : p.factoryOrderNumber === fo.orderNumber
      );
      return hydrateFactoryOrderFinancials(fo, paymentsList);
    });
  },
  async getFactoryOrderById(idOrNumber) {
    const clean = (idOrNumber || "").trim();
    if (!clean) return null;
    if (databaseUrl) {
      try {
        const client = getPrismaClient();
        if (client) {
          const fo = await client.factoryOrder.findFirst({
            where: {
              OR: [{ id: clean }, { orderNumber: clean }]
            },
            include: {
              payments: {
                orderBy: { createdAt: "desc" }
              }
            }
          });
          if (fo) {
            return hydrateFactoryOrderFinancials(fo);
          }
        }
      } catch (err) {
        if (isSchemaMismatchError(err)) {
          try {
            const client = getPrismaClient();
            if (client) {
              await ensureColumnsReady(client);
              const fo = await client.factoryOrder.findFirst({
                where: { OR: [{ id: clean }, { orderNumber: clean }] },
                include: { payments: { orderBy: { createdAt: "desc" } } }
              });
              if (fo) return hydrateFactoryOrderFinancials(fo);
            }
          } catch {
          }
        }
        logServerError(err, "db.getFactoryOrderById.prisma");
      }
    }
    const orders = await this.getFactoryOrders();
    return orders.find((o) => o.id === clean || o.orderNumber === clean) || null;
  },
  async getFactoryPayments(factoryOrderId) {
    if (factoryOrderId) {
      const order = await this.getFactoryOrderById(factoryOrderId);
      return order?.payments || [];
    }
    if (databaseUrl) {
      try {
        const client = getPrismaClient();
        if (client) {
          let list;
          try {
            list = await client.factoryPayment.findMany({
              orderBy: { createdAt: "desc" }
            });
          } catch (queryErr) {
            if (isSchemaMismatchError(queryErr)) {
              await ensureColumnsReady(client).catch(() => {
              });
              list = await client.factoryPayment.findMany({
                orderBy: { createdAt: "desc" }
              });
            } else {
              throw queryErr;
            }
          }
          return list.map(mapFactoryPaymentRecord);
        }
      } catch (err) {
        logServerError(err, "db.getFactoryPayments.prisma");
      }
    }
    memoryDB = loadLocalDB();
    if (!memoryDB.factoryPayments) memoryDB.factoryPayments = [];
    return [...memoryDB.factoryPayments].map(mapFactoryPaymentRecord).sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  },
  async addFactoryPayment(data, performedBy = "\u0627\u0644\u0625\u062F\u0627\u0631\u0629") {
    const cleanOrderId = (data.factoryOrderId || "").trim();
    const order = await this.getFactoryOrderById(cleanOrderId);
    if (!order) {
      throw new Error("\u0623\u0645\u0631 \u062A\u0634\u063A\u064A\u0644 \u0627\u0644\u0645\u0635\u0646\u0639 \u063A\u064A\u0631 \u0645\u0648\u062C\u0648\u062F \u0644\u062A\u0633\u062C\u064A\u0644 \u0627\u0644\u062F\u0641\u0639\u0629");
    }
    const numAmount = Number(data.amount);
    if (!Number.isFinite(numAmount) || numAmount <= 0) {
      throw new Error("\u0642\u064A\u0645\u0629 \u062F\u0641\u0639\u0629 \u0627\u0644\u0645\u0635\u0646\u0639 \u064A\u062C\u0628 \u0623\u0646 \u062A\u0643\u0648\u0646 \u0631\u0642\u0645\u0627\u064B \u0645\u0648\u062C\u0628\u0627\u064B \u0623\u0643\u0628\u0631 \u0645\u0646 \u0627\u0644\u0635\u0641\u0631");
    }
    const cleanReceipt = data.receiptNumber?.trim();
    if (cleanReceipt) {
      const existingDuplicate = (order.payments || []).find(
        (p) => p.status === "VALID" && p.receiptNumber && p.receiptNumber.trim().toLowerCase() === cleanReceipt.toLowerCase()
      );
      if (existingDuplicate) {
        throw new Error(`\u064A\u0648\u062C\u062F \u0628\u0627\u0644\u0641\u0639\u0644 \u062F\u0641\u0639\u0629 \u0645\u0633\u062C\u0644\u0629 \u0644\u0646\u0641\u0633 \u0623\u0645\u0631 \u0627\u0644\u0645\u0635\u0646\u0639 \u0628\u0646\u0641\u0633 \u0631\u0642\u0645 \u0627\u0644\u0625\u064A\u0635\u0627\u0644 / \u0627\u0644\u0645\u0631\u062C\u0639 (${cleanReceipt}) \u0628\u0642\u064A\u0645\u0629 ${existingDuplicate.amount} \u062C.`);
      }
    }
    const now = /* @__PURE__ */ new Date();
    const nowIso = now.toISOString();
    const paymentId = `fpay-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`;
    const safeMethod = normalizeFactoryPaymentMethod(data.method);
    const safeType = normalizeFactoryPaymentType(data.paymentType);
    const newPayment = {
      id: paymentId,
      factoryOrderId: order.id,
      factoryOrderNumber: order.orderNumber,
      bookingId: order.bookingId,
      bookingCode: order.bookingCode,
      amount: numAmount,
      method: safeMethod,
      paymentType: safeType,
      date: data.date?.trim() || nowIso.split("T")[0],
      notes: data.notes?.trim() || void 0,
      receiptNumber: cleanReceipt || void 0,
      recordedBy: performedBy,
      status: "VALID",
      createdAt: nowIso,
      updatedAt: nowIso
    };
    const priorValidPayments = (order.payments || []).filter((p) => p.status === "VALID");
    const newPaid = priorValidPayments.reduce((acc, p) => acc + p.amount, 0) + numAmount;
    const itemsTotal = (order.items || []).reduce((acc, item) => acc + (Number(item.totalFactoryPrice) || 0), 0);
    const costTotal = order.factoryCostTotal && order.factoryCostTotal > 0 ? order.factoryCostTotal : itemsTotal;
    const newRemaining = costTotal - newPaid;
    const newStatus = calculateFactoryPaymentStatus(newPaid, costTotal);
    const typeLabel = formatFactoryPaymentTypeLabel(safeType);
    const auditDetail = `\u062A\u0645 \u062A\u0633\u062C\u064A\u0644 (${typeLabel}) \u0644\u0644\u0645\u0635\u0646\u0639 \u0628\u0642\u064A\u0645\u0629 ${numAmount} \u062C.\u0645 \u0628\u0637\u0631\u064A\u0642\u0629 (${formatFactoryPaymentMethodLabel(safeMethod)}) \u0644\u0623\u0645\u0631 \u0627\u0644\u062A\u0634\u063A\u064A\u0644 ${order.orderNumber} (\u062D\u062C\u0632: ${order.bookingCode}) \u0628\u0648\u0627\u0633\u0637\u0629 (${performedBy}). \u0627\u0644\u0645\u0633\u062F\u062F \u0644\u0644\u0645\u0635\u0646\u0639: ${newPaid} \u062C\u060C \u0627\u0644\u0645\u062A\u0628\u0642\u064A: ${newRemaining} \u062C.${cleanReceipt ? ` \u0645\u0631\u062C\u0639: ${cleanReceipt}.` : ""}${newStatus === "OVERPAID" ? ` [\u062A\u0646\u0628\u064A\u0647: \u0633\u062F\u0627\u062F \u0628\u0627\u0644\u0632\u064A\u0627\u062F\u0629 \u0642\u062F\u0631\u0647 ${newPaid - costTotal} \u062C]` : ""}`;
    if (databaseUrl) {
      try {
        const client = getPrismaClient();
        if (client) {
          await ensureColumnsReady(client).catch(() => {
          });
          await client.$transaction(async (tx) => {
            await tx.factoryPayment.create({
              data: {
                id: newPayment.id,
                factoryOrderId: order.id,
                factoryOrderNumber: order.orderNumber,
                bookingId: order.bookingId,
                bookingCode: order.bookingCode,
                amount: newPayment.amount,
                method: newPayment.method,
                paymentType: safeType,
                date: newPayment.date,
                notes: newPayment.notes,
                receiptNumber: newPayment.receiptNumber,
                recordedBy: newPayment.recordedBy,
                status: newPayment.status
              }
            });
            await tx.factoryOrder.update({
              where: { id: order.id },
              data: {
                factoryCostTotal: costTotal,
                paidAmount: newPaid,
                remainingAmount: newRemaining,
                paymentStatus: newStatus,
                updatedAt: now
              }
            });
            await tx.auditLog.create({
              data: {
                id: `al-${Date.now()}-${Math.floor(Math.random() * 1e3)}`,
                bookingId: order.bookingId,
                bookingCode: order.bookingCode,
                action: "\u062A\u0633\u062C\u064A\u0644 \u062F\u0641\u0639\u0629 \u0645\u0635\u0646\u0639",
                performedBy,
                details: auditDetail
              }
            });
          });
        }
      } catch (err) {
        logServerError(err, "db.addFactoryPayment.prisma");
        throw new Error(`\u0641\u0634\u0644 \u062D\u0641\u0638 \u062F\u0641\u0639\u0629 \u0627\u0644\u0645\u0635\u0646\u0639 \u0641\u064A \u0642\u0627\u0639\u062F\u0629 \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A: ${err?.message || "\u062E\u0637\u0623 \u0641\u064A \u0627\u0644\u0627\u062A\u0635\u0627\u0644 \u0628\u0642\u0627\u0639\u062F\u0629 \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A"}`);
      }
    }
    memoryDB = loadLocalDB();
    if (!memoryDB.factoryPayments) memoryDB.factoryPayments = [];
    memoryDB.factoryPayments.unshift(newPayment);
    const memOrderIdx = memoryDB.factoryOrders.findIndex((o) => o.id === order.id || o.orderNumber === order.orderNumber);
    if (memOrderIdx !== -1) {
      memoryDB.factoryOrders[memOrderIdx].paidToFactoryAmount = newPaid;
      memoryDB.factoryOrders[memOrderIdx].remainingToFactoryAmount = newRemaining;
      memoryDB.factoryOrders[memOrderIdx].paymentStatus = newStatus;
      memoryDB.factoryOrders[memOrderIdx].updatedAt = nowIso;
    }
    if (!memoryDB.auditLogs) memoryDB.auditLogs = [];
    memoryDB.auditLogs.unshift({
      id: `al-${Date.now()}-${Math.floor(Math.random() * 1e3)}`,
      bookingId: order.bookingId,
      bookingCode: order.bookingCode,
      action: "\u062A\u0633\u062C\u064A\u0644 \u062F\u0641\u0639\u0629 \u0645\u0635\u0646\u0639",
      performedBy,
      details: auditDetail,
      timestamp: nowIso
    });
    saveLocalDB(memoryDB);
    const updatedOrder = await this.getFactoryOrderById(order.id) || {
      ...order,
      paidToFactoryAmount: newPaid,
      remainingToFactoryAmount: newRemaining,
      paymentStatus: newStatus,
      payments: [newPayment, ...order.payments || []]
    };
    return { payment: newPayment, factoryOrder: updatedOrder };
  },
  async updateFactoryPayment(paymentId, updates, performedBy = "\u0627\u0644\u0625\u062F\u0627\u0631\u0629") {
    const cleanPayId = (paymentId || "").trim();
    if (!cleanPayId) {
      throw new Error("\u064A\u0631\u062C\u0649 \u062A\u062D\u062F\u064A\u062F \u0645\u0639\u0631\u0651\u0641 \u0627\u0644\u062F\u0641\u0639\u0629 \u0627\u0644\u0645\u0637\u0644\u0648\u0628 \u062A\u0639\u062F\u064A\u0644\u0647\u0627");
    }
    memoryDB = loadLocalDB();
    if (!memoryDB.factoryPayments) memoryDB.factoryPayments = [];
    let payment = memoryDB.factoryPayments.find((p) => p.id === cleanPayId);
    let order = payment ? memoryDB.factoryOrders.find((o) => o.id === payment.factoryOrderId || o.orderNumber === payment.factoryOrderNumber) || null : null;
    if (databaseUrl) {
      try {
        const client = getPrismaClient();
        if (client) {
          await ensureColumnsReady(client).catch(() => {
          });
          const dbPay = await client.factoryPayment.findUnique({ where: { id: cleanPayId } });
          if (dbPay) {
            payment = mapFactoryPaymentRecord(dbPay);
            const dbOrder = await client.factoryOrder.findUnique({
              where: { id: dbPay.factoryOrderId },
              include: { payments: { orderBy: { createdAt: "desc" } } }
            });
            if (dbOrder) {
              order = hydrateFactoryOrderFinancials(dbOrder);
            }
          }
        }
      } catch (err) {
        logServerError(err, "db.updateFactoryPayment.resolve");
      }
    }
    if (!payment) {
      throw new Error("\u062F\u0641\u0639\u0629 \u0627\u0644\u0645\u0635\u0646\u0639 \u0627\u0644\u0645\u0631\u0627\u062F \u062A\u0639\u062F\u064A\u0644\u0647\u0627 \u063A\u064A\u0631 \u0645\u0648\u062C\u0648\u062F\u0629");
    }
    if (!order) {
      order = await this.getFactoryOrderById(payment.factoryOrderId || payment.factoryOrderNumber);
    }
    if (!order) {
      throw new Error("\u0623\u0645\u0631 \u0627\u0644\u0645\u0635\u0646\u0639 \u0627\u0644\u0645\u0631\u062A\u0628\u0637 \u0628\u0627\u0644\u062F\u0641\u0639\u0629 \u063A\u064A\u0631 \u0645\u0648\u062C\u0648\u062F");
    }
    const oldAmount = payment.amount;
    const oldMethod = payment.method;
    const oldReceipt = payment.receiptNumber;
    const updatedPayment = { ...payment };
    if (updates.amount !== void 0) {
      const num = Number(updates.amount);
      if (!Number.isFinite(num) || num <= 0) {
        throw new Error("\u0642\u064A\u0645\u0629 \u0627\u0644\u062F\u0641\u0639\u0629 \u0627\u0644\u0645\u0639\u062F\u0644\u0629 \u064A\u062C\u0628 \u0623\u0646 \u062A\u0643\u0648\u0646 \u0631\u0642\u0645\u0627\u064B \u0645\u0648\u062C\u0628\u0627\u064B \u0623\u0643\u0628\u0631 \u0645\u0646 \u0627\u0644\u0635\u0641\u0631");
      }
      updatedPayment.amount = num;
    }
    if (updates.method !== void 0) {
      updatedPayment.method = normalizeFactoryPaymentMethod(updates.method);
    }
    if (updates.paymentType !== void 0) {
      updatedPayment.paymentType = normalizeFactoryPaymentType(updates.paymentType);
    }
    if (updates.date !== void 0) {
      updatedPayment.date = updates.date.trim() || payment.date;
    }
    if (updates.notes !== void 0) {
      updatedPayment.notes = updates.notes.trim() || void 0;
    }
    const siblingPayments = order.payments && order.payments.length > 0 ? order.payments : memoryDB.factoryPayments.filter((p) => p.factoryOrderId === order.id || p.factoryOrderNumber === order.orderNumber);
    if (updates.receiptNumber !== void 0) {
      const cleanRec = updates.receiptNumber.trim() || void 0;
      if (cleanRec && cleanRec !== oldReceipt) {
        const dup = siblingPayments.find(
          (p) => p.id !== cleanPayId && p.status === "VALID" && p.receiptNumber && p.receiptNumber.trim().toLowerCase() === cleanRec.toLowerCase()
        );
        if (dup) {
          throw new Error(`\u0631\u0642\u0645 \u0627\u0644\u0625\u064A\u0635\u0627\u0644 / \u0627\u0644\u0645\u0631\u062C\u0639 (${cleanRec}) \u0645\u0633\u062A\u062E\u062F\u0645 \u0628\u0627\u0644\u0641\u0639\u0644 \u0641\u064A \u062F\u0641\u0639\u0629 \u0623\u062E\u0631\u0649 \u0644\u0646\u0641\u0633 \u0623\u0645\u0631 \u0627\u0644\u0645\u0635\u0646\u0639.`);
        }
      }
      updatedPayment.receiptNumber = cleanRec;
    }
    const now = /* @__PURE__ */ new Date();
    const nowIso = now.toISOString();
    updatedPayment.updatedAt = nowIso;
    const mergedPayments = siblingPayments.map((p) => p.id === cleanPayId ? updatedPayment : p);
    if (!mergedPayments.some((p) => p.id === cleanPayId)) {
      mergedPayments.unshift(updatedPayment);
    }
    const allValidPayments = mergedPayments.filter((p) => p.status === "VALID");
    const newPaid = allValidPayments.reduce((acc, p) => acc + p.amount, 0);
    const itemsTotal = (order.items || []).reduce((acc, item) => acc + (item.totalFactoryPrice || 0), 0);
    const costTotal = order.factoryCostTotal && order.factoryCostTotal > 0 ? order.factoryCostTotal : itemsTotal;
    const newRemaining = costTotal - newPaid;
    const newStatus = calculateFactoryPaymentStatus(newPaid, costTotal);
    const auditDetail = `\u062A\u0645 \u062A\u0639\u062F\u064A\u0644 \u062F\u0641\u0639\u0629 \u0627\u0644\u0645\u0635\u0646\u0639 (\u0627\u0644\u0645\u0639\u0631\u0641: ${updatedPayment.id} - ${formatFactoryPaymentTypeLabel(updatedPayment.paymentType)}) \u0644\u0623\u0645\u0631 \u0627\u0644\u062A\u0634\u063A\u064A\u0644 ${order.orderNumber} \u0628\u0648\u0627\u0633\u0637\u0629 (${performedBy}). \u0627\u0644\u0645\u0628\u0644\u063A: \u0643\u0627\u0646 ${oldAmount} \u062C \u0648\u0623\u0635\u0628\u062D ${updatedPayment.amount} \u062C\u060C \u0627\u0644\u0637\u0631\u064A\u0642\u0629: ${oldMethod} -> ${updatedPayment.method}. \u0627\u0644\u0645\u0633\u062F\u062F \u0627\u0644\u062C\u062F\u064A\u062F: ${newPaid} \u062C\u060C \u0627\u0644\u0645\u062A\u0628\u0642\u064A: ${newRemaining} \u062C.`;
    if (databaseUrl) {
      try {
        const client = getPrismaClient();
        if (client) {
          await ensureColumnsReady(client).catch(() => {
          });
          await client.$transaction(async (tx) => {
            await tx.factoryPayment.update({
              where: { id: updatedPayment.id },
              data: {
                amount: updatedPayment.amount,
                method: updatedPayment.method,
                paymentType: normalizeFactoryPaymentType(updatedPayment.paymentType),
                date: updatedPayment.date,
                notes: updatedPayment.notes ?? null,
                receiptNumber: updatedPayment.receiptNumber ?? null,
                updatedAt: now
              }
            });
            await tx.factoryOrder.update({
              where: { id: order.id },
              data: {
                factoryCostTotal: costTotal,
                paidAmount: newPaid,
                remainingAmount: newRemaining,
                paymentStatus: newStatus,
                updatedAt: now
              }
            });
            await tx.auditLog.create({
              data: {
                id: `al-${Date.now()}-${Math.floor(Math.random() * 1e3)}`,
                bookingId: order.bookingId,
                bookingCode: order.bookingCode,
                action: "\u062A\u0639\u062F\u064A\u0644 \u062F\u0641\u0639\u0629 \u0645\u0635\u0646\u0639",
                performedBy,
                details: auditDetail
              }
            });
          });
        }
      } catch (err) {
        logServerError(err, "db.updateFactoryPayment.prisma");
        throw new Error(`\u0641\u0634\u0644 \u062A\u0639\u062F\u064A\u0644 \u062F\u0641\u0639\u0629 \u0627\u0644\u0645\u0635\u0646\u0639 \u0641\u064A \u0642\u0627\u0639\u062F\u0629 \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A: ${err?.message || "\u062E\u0637\u0623 \u0641\u064A \u0627\u0644\u0627\u062A\u0635\u0627\u0644 \u0628\u0642\u0627\u0639\u062F\u0629 \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A"}`);
      }
    }
    const memPayIdx = memoryDB.factoryPayments.findIndex((p) => p.id === cleanPayId);
    if (memPayIdx !== -1) {
      memoryDB.factoryPayments[memPayIdx] = updatedPayment;
    } else {
      memoryDB.factoryPayments.unshift(updatedPayment);
    }
    const memOrderIdx = memoryDB.factoryOrders.findIndex((o) => o.id === order.id || o.orderNumber === order.orderNumber);
    const updatedOrder = {
      ...order,
      paidToFactoryAmount: newPaid,
      remainingToFactoryAmount: newRemaining,
      paymentStatus: newStatus,
      payments: mergedPayments,
      updatedAt: nowIso
    };
    if (memOrderIdx !== -1) {
      memoryDB.factoryOrders[memOrderIdx] = updatedOrder;
    }
    if (!memoryDB.auditLogs) memoryDB.auditLogs = [];
    memoryDB.auditLogs.unshift({
      id: `al-${Date.now()}-${Math.floor(Math.random() * 1e3)}`,
      bookingId: order.bookingId,
      bookingCode: order.bookingCode,
      action: "\u062A\u0639\u062F\u064A\u0644 \u062F\u0641\u0639\u0629 \u0645\u0635\u0646\u0639",
      performedBy,
      details: auditDetail,
      timestamp: nowIso
    });
    saveLocalDB(memoryDB);
    return { payment: updatedPayment, factoryOrder: updatedOrder };
  },
  async deleteFactoryPayment(paymentId, performedBy = "\u0627\u0644\u0625\u062F\u0627\u0631\u0629", reason = "\u062D\u0630\u0641 \u062F\u0641\u0639\u0629 \u0645\u0633\u062C\u0644\u0629 \u0628\u0627\u0644\u062E\u0637\u0623") {
    const cleanPayId = (paymentId || "").trim();
    if (!cleanPayId) {
      throw new Error("\u064A\u0631\u062C\u0649 \u062A\u062D\u062F\u064A\u062F \u0645\u0639\u0631\u0651\u0641 \u0627\u0644\u062F\u0641\u0639\u0629 \u0627\u0644\u0645\u0637\u0644\u0648\u0628 \u062D\u0630\u0641\u0647\u0627");
    }
    memoryDB = loadLocalDB();
    if (!memoryDB.factoryPayments) memoryDB.factoryPayments = [];
    let payment = memoryDB.factoryPayments.find((p) => p.id === cleanPayId);
    let order = payment ? memoryDB.factoryOrders.find((o) => o.id === payment.factoryOrderId || o.orderNumber === payment.factoryOrderNumber) || null : null;
    if (databaseUrl) {
      try {
        const client = getPrismaClient();
        if (client) {
          await ensureColumnsReady(client).catch(() => {
          });
          const dbPay = await client.factoryPayment.findUnique({ where: { id: cleanPayId } });
          if (dbPay) {
            payment = mapFactoryPaymentRecord(dbPay);
            const dbOrder = await client.factoryOrder.findUnique({
              where: { id: dbPay.factoryOrderId },
              include: { payments: { orderBy: { createdAt: "desc" } } }
            });
            if (dbOrder) {
              order = hydrateFactoryOrderFinancials(dbOrder);
            }
          }
        }
      } catch (err) {
        logServerError(err, "db.deleteFactoryPayment.resolve");
      }
    }
    if (!payment) {
      throw new Error("\u062F\u0641\u0639\u0629 \u0627\u0644\u0645\u0635\u0646\u0639 \u0627\u0644\u0645\u0631\u0627\u062F \u062D\u0630\u0641\u0647\u0627 \u063A\u064A\u0631 \u0645\u0648\u062C\u0648\u062F\u0629");
    }
    if (!order) {
      order = await this.getFactoryOrderById(payment.factoryOrderId || payment.factoryOrderNumber);
    }
    if (!order) {
      throw new Error("\u0623\u0645\u0631 \u0627\u0644\u0645\u0635\u0646\u0639 \u0627\u0644\u0645\u0631\u062A\u0628\u0637 \u0628\u0627\u0644\u062F\u0641\u0639\u0629 \u063A\u064A\u0631 \u0645\u0648\u062C\u0648\u062F");
    }
    const basePayments = order.payments && order.payments.length > 0 ? order.payments : memoryDB.factoryPayments.filter((p) => p.factoryOrderId === order.id || p.factoryOrderNumber === order.orderNumber);
    const remainingAllPayments = basePayments.filter((p) => p.id !== cleanPayId);
    const remainingValidPayments = remainingAllPayments.filter((p) => p.status === "VALID");
    const newPaid = remainingValidPayments.reduce((acc, p) => acc + p.amount, 0);
    const itemsTotal = (order.items || []).reduce((acc, item) => acc + (item.totalFactoryPrice || 0), 0);
    const costTotal = order.factoryCostTotal && order.factoryCostTotal > 0 ? order.factoryCostTotal : itemsTotal;
    const newRemaining = costTotal - newPaid;
    const newStatus = calculateFactoryPaymentStatus(newPaid, costTotal);
    const now = /* @__PURE__ */ new Date();
    const nowIso = now.toISOString();
    const auditDetail = `\u0642\u0627\u0645 \u0627\u0644\u0625\u062F\u0627\u0631\u064A (${performedBy}) \u0628\u062D\u0630\u0641 \u062F\u0641\u0639\u0629 \u0645\u0635\u0646\u0639 \u0628\u0642\u064A\u0645\u0629 ${payment.amount} \u062C.\u0645 (${formatFactoryPaymentTypeLabel(payment.paymentType)}\u060C \u0637\u0631\u064A\u0642\u0629: ${payment.method}\u060C \u0625\u064A\u0635\u0627\u0644: ${payment.receiptNumber || "\u0628\u062F\u0648\u0646"}) \u0644\u0623\u0645\u0631 \u0627\u0644\u062A\u0634\u063A\u064A\u0644 ${order.orderNumber}. \u0627\u0644\u0633\u0628\u0628: ${reason}. \u0627\u0644\u0645\u0633\u062F\u062F \u0627\u0644\u062C\u062F\u064A\u062F: ${newPaid} \u062C\u060C \u0627\u0644\u0645\u062A\u0628\u0642\u064A: ${newRemaining} \u062C.`;
    if (databaseUrl) {
      try {
        const client = getPrismaClient();
        if (client) {
          await client.$transaction(async (tx) => {
            await tx.factoryPayment.delete({
              where: { id: cleanPayId }
            });
            await tx.factoryOrder.update({
              where: { id: order.id },
              data: {
                factoryCostTotal: costTotal,
                paidAmount: newPaid,
                remainingAmount: newRemaining,
                paymentStatus: newStatus,
                updatedAt: now
              }
            });
            await tx.auditLog.create({
              data: {
                id: `al-${Date.now()}-${Math.floor(Math.random() * 1e3)}`,
                bookingId: order.bookingId,
                bookingCode: order.bookingCode,
                action: "\u062D\u0630\u0641 \u062F\u0641\u0639\u0629 \u0645\u0635\u0646\u0639",
                performedBy,
                details: auditDetail
              }
            });
          });
        }
      } catch (err) {
        logServerError(err, "db.deleteFactoryPayment.prisma");
        throw new Error(`\u0641\u0634\u0644 \u062D\u0630\u0641 \u062F\u0641\u0639\u0629 \u0627\u0644\u0645\u0635\u0646\u0639 \u0645\u0646 \u0642\u0627\u0639\u062F\u0629 \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A: ${err?.message || "\u062E\u0637\u0623 \u0641\u064A \u0627\u0644\u0627\u062A\u0635\u0627\u0644 \u0628\u0642\u0627\u0639\u062F\u0629 \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A"}`);
      }
    }
    memoryDB.factoryPayments = memoryDB.factoryPayments.filter((p) => p.id !== cleanPayId);
    const updatedOrder = {
      ...order,
      paidToFactoryAmount: newPaid,
      remainingToFactoryAmount: newRemaining,
      paymentStatus: newStatus,
      payments: remainingAllPayments,
      updatedAt: nowIso
    };
    const memOrderIdx = memoryDB.factoryOrders.findIndex((o) => o.id === order.id || o.orderNumber === order.orderNumber);
    if (memOrderIdx !== -1) {
      memoryDB.factoryOrders[memOrderIdx] = updatedOrder;
    }
    if (!memoryDB.auditLogs) memoryDB.auditLogs = [];
    memoryDB.auditLogs.unshift({
      id: `al-${Date.now()}-${Math.floor(Math.random() * 1e3)}`,
      bookingId: order.bookingId,
      bookingCode: order.bookingCode,
      action: "\u062D\u0630\u0641 \u062F\u0641\u0639\u0629 \u0645\u0635\u0646\u0639",
      performedBy,
      details: auditDetail,
      timestamp: nowIso
    });
    saveLocalDB(memoryDB);
    return { success: true, factoryOrder: updatedOrder };
  },
  async updateFactoryOrderStatus(orderId, status, performedBy = "\u0627\u0644\u0645\u0635\u0646\u0639") {
    memoryDB = loadLocalDB();
    let fo = memoryDB.factoryOrders.find((item) => item.id === orderId || item.orderNumber === orderId) || null;
    if (!fo) {
      fo = await this.getFactoryOrderById(orderId);
    }
    if (!fo) return null;
    fo.status = status;
    fo.updatedAt = (/* @__PURE__ */ new Date()).toISOString();
    if (databaseUrl) {
      try {
        const client = getPrismaClient();
        if (client) {
          await client.factoryOrder.updateMany({
            where: { OR: [{ id: orderId }, { orderNumber: orderId }] },
            data: { status, updatedAt: /* @__PURE__ */ new Date() }
          });
        }
      } catch (err) {
        logServerError(err, "db.updateFactoryOrderStatus.prisma");
      }
    }
    const booking = memoryDB.bookings.find((b) => b.id === fo.bookingId);
    if (booking) {
      if (status === "COMPLETED") {
        booking.status = "READY_FOR_DELIVERY";
        booking.statusNotes = "\u062A\u0645 \u0627\u0644\u0627\u0646\u062A\u0647\u0627\u0621 \u0645\u0646 \u062A\u062C\u0647\u064A\u0632 \u0648\u062A\u063A\u0644\u064A\u0641 \u0643\u0627\u0641\u0629 \u0627\u0644\u0648\u062C\u0628\u0627\u062A \u0641\u064A \u0627\u0644\u0645\u0635\u0646\u0639\u060C \u0627\u0644\u0648\u062C\u0628\u0627\u062A \u062C\u0627\u0647\u0632\u0629 \u0644\u0644\u0634\u062D\u0646 \u0648\u0627\u0644\u062A\u0633\u0644\u064A\u0645.";
      } else if (status === "PREPARING") {
        booking.status = "IN_PRODUCTION";
        booking.statusNotes = "\u062C\u0627\u0631\u064A \u0627\u0644\u062A\u062C\u0647\u064A\u0632 \u0648\u0627\u0644\u062A\u0639\u0628\u0626\u0629 \u0641\u064A \u0627\u0644\u0645\u0635\u0646\u0639 \u062D\u0627\u0644\u064A\u0627\u064B.";
      }
      booking.updatedAt = (/* @__PURE__ */ new Date()).toISOString();
    }
    this.addAuditLog({
      bookingId: fo.bookingId,
      bookingCode: fo.bookingCode || (booking ? booking.bookingCode : "FACTORY_ORDER"),
      action: "\u062A\u062D\u062F\u064A\u062B \u062D\u0627\u0644\u0629 \u0623\u0645\u0631 \u0627\u0644\u0645\u0635\u0646\u0639",
      performedBy,
      details: `\u062A\u0645 \u062A\u062D\u062F\u064A\u062B \u062D\u0627\u0644\u0629 \u0623\u0645\u0631 \u0627\u0644\u0645\u0635\u0646\u0639 ${fo.orderNumber} \u0625\u0644\u0649 ${status}`
    });
    saveLocalDB(memoryDB);
    return fo;
  },
  async updateFactoryOrder(orderId, updates, performedBy = "\u0627\u0644\u0625\u062F\u0627\u0631\u0629") {
    const cleanOrderId = (orderId || "").trim();
    if (!cleanOrderId) {
      throw new Error("\u064A\u0631\u062C\u0649 \u062A\u062D\u062F\u064A\u062F \u0645\u0639\u0631\u0651\u0641 \u0623\u0648 \u0631\u0642\u0645 \u0623\u0645\u0631 \u062A\u0634\u063A\u064A\u0644 \u0627\u0644\u0645\u0635\u0646\u0639 \u0644\u0644\u062A\u0639\u062F\u064A\u0644");
    }
    const currentOrder = await this.getFactoryOrderById(cleanOrderId);
    if (!currentOrder) {
      throw new Error(`\u0623\u0645\u0631 \u062A\u0634\u063A\u064A\u0644 \u0627\u0644\u0645\u0635\u0646\u0639 \u063A\u064A\u0631 \u0645\u0648\u062C\u0648\u062F: ${cleanOrderId}`);
    }
    memoryDB = loadLocalDB();
    if (!memoryDB.factoryPayments) memoryDB.factoryPayments = [];
    const prevCostTotal = currentOrder.factoryCostTotal || 0;
    const prevPaidTotal = currentOrder.paidToFactoryAmount || 0;
    const meals = await this.getMeals(true);
    const mealsMap = new Map(meals.map((m) => [m.code, m]));
    let newItems = currentOrder.items;
    let newCostTotal = prevCostTotal;
    if (updates.items && Array.isArray(updates.items)) {
      if (updates.items.length === 0) {
        throw new Error("\u064A\u062C\u0628 \u0623\u0646 \u064A\u062D\u062A\u0648\u064A \u0623\u0645\u0631 \u062A\u0634\u063A\u064A\u0644 \u0627\u0644\u0645\u0635\u0646\u0639 \u0639\u0644\u0649 \u0635\u0646\u0641 \u0648\u0627\u062D\u062F \u0639\u0644\u0649 \u0627\u0644\u0623\u0642\u0644");
      }
      newCostTotal = 0;
      newItems = updates.items.map((it) => {
        const meal = mealsMap.get(it.mealCode);
        if (!meal) {
          throw new Error(`\u0627\u0644\u0648\u062C\u0628\u0629 ${it.mealCode} \u063A\u064A\u0631 \u0645\u0648\u062C\u0648\u062F\u0629 \u0641\u064A \u0627\u0644\u0645\u0646\u064A\u0648 \u0627\u0644\u0645\u0639\u062A\u0645\u062F`);
        }
        const qty = Math.max(1, Math.floor(Number(it.quantity) || 0));
        if (!Number.isFinite(qty) || qty <= 0) {
          throw new Error(`\u0643\u0645\u064A\u0629 \u063A\u064A\u0631 \u0635\u0627\u0644\u062D\u0629 \u0644\u0644\u0635\u0646\u0641 ${it.mealCode}`);
        }
        const baseFactPrice = meal.factoryPrice || 0;
        const hasJuice = meal.hasJuice;
        let sweetDelta = 0;
        let sweetLabel = "\u0628\u062F\u0648\u0646 \u0642\u0637\u0639\u0629 \u0634\u0631\u0642\u064A";
        const sweetOpt = it.orientalSweetOption || "none";
        if (sweetOpt === "add_with_juice") {
          sweetDelta = 10;
          sweetLabel = "\u0625\u0636\u0627\u0641\u0629 \u0642\u0637\u0639\u0629 \u0634\u0631\u0642\u064A \u0645\u0639 \u0627\u0644\u0639\u0635\u064A\u0631 (+10 \u062C \u0644\u0644\u0645\u0635\u0646\u0639)";
        } else if (sweetOpt === "replace_juice") {
          sweetDelta = 5;
          sweetLabel = "\u0627\u0633\u062A\u0628\u062F\u0627\u0644 \u0627\u0644\u0639\u0635\u064A\u0631 \u0628\u0642\u0637\u0639\u0629 \u0634\u0631\u0642\u064A (+5 \u062C \u0644\u0644\u0645\u0635\u0646\u0639)";
        }
        let drinkDelta = 0;
        let drinkLabel = "\u0639\u0635\u064A\u0631 \u062C\u0647\u064A\u0646\u0629 \u0627\u0644\u0642\u064A\u0627\u0633\u064A";
        let specialInstructions = "\u0639\u0635\u064A\u0631 \u062C\u0647\u064A\u0646\u0629 \u0627\u0644\u0642\u064A\u0627\u0633\u064A";
        if (sweetOpt === "replace_juice") {
          drinkLabel = "\u0627\u0644\u0639\u0635\u064A\u0631 \u0645\u0633\u062A\u0628\u062F\u0644 \u0628\u0642\u0637\u0639\u0629 \u0634\u0631\u0642\u064A";
          specialInstructions = "\u0627\u0633\u062A\u0628\u062F\u0627\u0644 \u0627\u0644\u0639\u0635\u064A\u0631 \u0628\u0642\u0637\u0639\u0629 \u0634\u0631\u0642\u064A \u062D\u0644\u0648\u064A\u0627\u062A";
        } else if (hasJuice) {
          if (it.drinkOption === "pepsi") {
            drinkDelta = FACTORY_PEPSI_ACCOUNTING.netAdjustment;
            drinkLabel = "\u0627\u0633\u062A\u0628\u062F\u0627\u0644 \u0627\u0644\u0639\u0635\u064A\u0631 \u0628\u0643\u0627\u0646\u0632";
            specialInstructions = "\u0627\u0633\u062A\u0628\u062F\u0627\u0644 \u0627\u0644\u0639\u0635\u064A\u0631 \u0628\u0643\u0627\u0646\u0632";
          } else if (it.drinkOption === "no_juice") {
            drinkDelta = -FACTORY_PEPSI_ACCOUNTING.totalJuiceDeduction;
            drinkLabel = "\u0628\u062F\u0648\u0646 \u0639\u0635\u064A\u0631";
            specialInstructions = "\u0628\u062F\u0648\u0646 \u0639\u0635\u064A\u0631";
          }
        } else {
          drinkLabel = "\u0628\u062F\u0648\u0646 \u0639\u0635\u064A\u0631 (\u0623\u0635\u0644\u064A\u0629)";
          specialInstructions = "\u0648\u062C\u0628\u0629 \u0623\u0635\u0644\u064A\u0629 \u0628\u062F\u0648\u0646 \u0639\u0635\u064A\u0631";
        }
        const unitFactPrice = Math.max(0, baseFactPrice + drinkDelta + sweetDelta);
        const itemTotal = unitFactPrice * qty;
        newCostTotal += itemTotal;
        return {
          mealCode: meal.code,
          mealName: meal.name,
          quantity: qty,
          drinkOption: it.drinkOption,
          drinkLabel,
          orientalSweetOption: sweetOpt,
          orientalSweetLabel: sweetLabel,
          orientalSweetFactoryAdjustment: sweetDelta,
          ingredients: meal.ingredients,
          baseFactoryPrice: baseFactPrice,
          factoryDrinkAdjustment: drinkDelta,
          unitFactoryPrice: unitFactPrice,
          totalFactoryPrice: itemTotal,
          specialInstructions
        };
      });
    }
    const existingPayments = (currentOrder.payments && currentOrder.payments.length > 0 ? currentOrder.payments : memoryDB.factoryPayments.filter(
      (p) => p.factoryOrderId ? p.factoryOrderId === currentOrder.id : p.factoryOrderNumber === currentOrder.orderNumber
    )).map(mapFactoryPaymentRecord);
    const now = /* @__PURE__ */ new Date();
    const nowIso = now.toISOString();
    const paymentChanges = updates.paymentChanges;
    const deleteIdsSet = new Set(
      Array.isArray(paymentChanges?.deleteIds) ? paymentChanges.deleteIds.map((id) => String(id).trim()).filter(Boolean) : []
    );
    const paymentUpdatesList = Array.isArray(paymentChanges?.update) ? paymentChanges.update : [];
    const paymentAddsList = Array.isArray(paymentChanges?.add) ? paymentChanges.add : [];
    for (const delId of deleteIdsSet) {
      const target = existingPayments.find((p) => p.id === delId);
      if (!target) {
        throw new Error(`\u0627\u0644\u062F\u0641\u0639\u0629 \u0627\u0644\u0645\u0631\u0627\u062F \u062D\u0630\u0641\u0647\u0627 (${delId}) \u0644\u0627 \u062A\u0646\u062A\u0645\u064A \u0625\u0644\u0649 \u0623\u0645\u0631 \u0627\u0644\u0645\u0635\u0646\u0639 ${currentOrder.orderNumber}`);
      }
    }
    const updatedPaymentsToPersist = [];
    for (const upd of paymentUpdatesList) {
      const updId = String(upd.id || "").trim();
      if (!updId || deleteIdsSet.has(updId)) continue;
      const target = existingPayments.find((p) => p.id === updId);
      if (!target) {
        throw new Error(`\u0627\u0644\u062F\u0641\u0639\u0629 \u0627\u0644\u0645\u0631\u0627\u062F \u062A\u0639\u062F\u064A\u0644\u0647\u0627 (${updId}) \u0644\u0627 \u062A\u0646\u062A\u0645\u064A \u0625\u0644\u0649 \u0623\u0645\u0631 \u0627\u0644\u0645\u0635\u0646\u0639 ${currentOrder.orderNumber}`);
      }
      const nextAmount = upd.amount !== void 0 ? Number(upd.amount) : target.amount;
      if (!Number.isFinite(nextAmount) || nextAmount <= 0) {
        throw new Error("\u0642\u064A\u0645\u0629 \u0627\u0644\u062F\u0641\u0639\u0629 \u0627\u0644\u0645\u0639\u062F\u0644\u0629 \u0644\u0644\u0645\u0635\u0646\u0639 \u064A\u062C\u0628 \u0623\u0646 \u062A\u0643\u0648\u0646 \u0631\u0642\u0645\u0627\u064B \u0645\u0648\u062C\u0628\u0627\u064B \u0623\u0643\u0628\u0631 \u0645\u0646 \u0627\u0644\u0635\u0641\u0631");
      }
      updatedPaymentsToPersist.push({
        ...target,
        amount: nextAmount,
        method: upd.method !== void 0 ? normalizeFactoryPaymentMethod(upd.method) : target.method,
        paymentType: upd.paymentType !== void 0 ? normalizeFactoryPaymentType(upd.paymentType) : normalizeFactoryPaymentType(target.paymentType),
        date: upd.date !== void 0 ? upd.date.trim() || target.date : target.date,
        notes: upd.notes !== void 0 ? upd.notes.trim() || void 0 : target.notes,
        receiptNumber: upd.receiptNumber !== void 0 ? upd.receiptNumber.trim() || void 0 : target.receiptNumber,
        updatedAt: nowIso
      });
    }
    const addedPaymentsToPersist = paymentAddsList.map((addItem, index) => {
      const numAmount = Number(addItem.amount);
      if (!Number.isFinite(numAmount) || numAmount <= 0) {
        throw new Error("\u0642\u064A\u0645\u0629 \u0623\u064A \u062F\u0641\u0639\u0629 \u0623\u0648 \u0639\u0631\u0628\u0648\u0646 \u062C\u062F\u064A\u062F \u0644\u0644\u0645\u0635\u0646\u0639 \u064A\u062C\u0628 \u0623\u0646 \u062A\u0643\u0648\u0646 \u0631\u0642\u0645\u0627\u064B \u0645\u0648\u062C\u0628\u0627\u064B \u0623\u0643\u0628\u0631 \u0645\u0646 \u0627\u0644\u0635\u0641\u0631");
      }
      return {
        id: `fpay-${Date.now()}-${index}-${Math.floor(100 + Math.random() * 900)}`,
        factoryOrderId: currentOrder.id,
        factoryOrderNumber: currentOrder.orderNumber,
        bookingId: currentOrder.bookingId,
        bookingCode: currentOrder.bookingCode,
        amount: numAmount,
        method: normalizeFactoryPaymentMethod(addItem.method),
        paymentType: normalizeFactoryPaymentType(addItem.paymentType),
        date: addItem.date?.trim() || nowIso.split("T")[0],
        notes: addItem.notes?.trim() || void 0,
        receiptNumber: addItem.receiptNumber?.trim() || void 0,
        recordedBy: performedBy,
        status: "VALID",
        createdAt: nowIso,
        updatedAt: nowIso
      };
    });
    const updatesMap = new Map(updatedPaymentsToPersist.map((p) => [p.id, p]));
    const retainedPayments = existingPayments.filter((p) => !deleteIdsSet.has(p.id)).map((p) => updatesMap.get(p.id) || p);
    const resultingPayments = [...addedPaymentsToPersist, ...retainedPayments];
    const seenReceipts = /* @__PURE__ */ new Set();
    for (const p of resultingPayments) {
      if (p.status === "VALID" && p.receiptNumber) {
        const key = p.receiptNumber.trim().toLowerCase();
        if (seenReceipts.has(key)) {
          throw new Error(`\u0631\u0642\u0645 \u0627\u0644\u0625\u064A\u0635\u0627\u0644 / \u0627\u0644\u0645\u0631\u062C\u0639 (${p.receiptNumber}) \u0645\u0643\u0631\u0631 \u0641\u064A \u0623\u0643\u062B\u0631 \u0645\u0646 \u062F\u0641\u0639\u0629 \u0644\u0646\u0641\u0633 \u0623\u0645\u0631 \u0627\u0644\u0645\u0635\u0646\u0639.`);
        }
        seenReceipts.add(key);
      }
    }
    const validPayments = resultingPayments.filter((p) => p.status === "VALID");
    const totalPaid = validPayments.reduce((acc, p) => acc + p.amount, 0);
    const newRemaining = newCostTotal - totalPaid;
    const newPaymentStatus = calculateFactoryPaymentStatus(totalPaid, newCostTotal);
    const newVersion = (currentOrder.version || 1) + 1;
    const updatedOrder = {
      ...currentOrder,
      version: newVersion,
      eventDate: updates.eventDate?.trim() || currentOrder.eventDate,
      deliveryTime: updates.deliveryTime?.trim() || currentOrder.deliveryTime,
      deliveryLocation: updates.deliveryLocation?.trim() || currentOrder.deliveryLocation,
      packagingNotes: updates.packagingNotes !== void 0 ? updates.packagingNotes : currentOrder.packagingNotes,
      items: newItems,
      factoryCostTotal: newCostTotal,
      paidToFactoryAmount: totalPaid,
      remainingToFactoryAmount: newRemaining,
      paymentStatus: newPaymentStatus,
      payments: resultingPayments,
      updatedAt: nowIso
    };
    const paymentDiffParts = [];
    if (addedPaymentsToPersist.length > 0) {
      const addedSum = addedPaymentsToPersist.reduce((s, p) => s + p.amount, 0);
      paymentDiffParts.push(`\u0625\u0636\u0627\u0641\u0629 ${addedPaymentsToPersist.length} \u062F\u0641\u0639\u0629 (${addedSum} \u062C)`);
    }
    if (updatedPaymentsToPersist.length > 0) {
      paymentDiffParts.push(`\u062A\u0639\u062F\u064A\u0644 ${updatedPaymentsToPersist.length} \u062F\u0641\u0639\u0629`);
    }
    if (deleteIdsSet.size > 0) {
      paymentDiffParts.push(`\u062D\u0630\u0641 ${deleteIdsSet.size} \u062F\u0641\u0639\u0629`);
    }
    const paymentAuditNote = paymentDiffParts.length > 0 ? ` \u062A\u0639\u062F\u064A\u0644\u0627\u062A \u0627\u0644\u062F\u0641\u0639\u0627\u062A: [${paymentDiffParts.join("\u060C ")}] (\u0627\u0644\u0645\u0633\u062F\u062F \u0643\u0627\u0646 ${prevPaidTotal} \u062C \u0648\u0623\u0635\u0628\u062D ${totalPaid} \u062C).` : "";
    const auditDetail = `\u062A\u0645 \u062A\u0639\u062F\u064A\u0644 \u0623\u0645\u0631 \u062A\u0634\u063A\u064A\u0644 \u0627\u0644\u0645\u0635\u0646\u0639 ${currentOrder.orderNumber} (\u062A\u0631\u0642\u064A\u0629 \u0644\u0644\u0625\u0635\u062F\u0627\u0631 v${newVersion}) \u0628\u0648\u0627\u0633\u0637\u0629 (${performedBy}). \u062A\u0643\u0644\u0641\u0629 \u0627\u0644\u0645\u0635\u0646\u0639 \u0627\u0644\u0633\u0627\u0628\u0642\u0629: ${prevCostTotal} \u062C\u060C \u0627\u0644\u062A\u0643\u0644\u0641\u0629 \u0627\u0644\u062C\u062F\u064A\u062F\u0629: ${newCostTotal} \u062C. \u0627\u0644\u0645\u0633\u062F\u062F \u0627\u0644\u0641\u0639\u0644\u064A \u0644\u0644\u0645\u0635\u0646\u0639: ${totalPaid} \u062C\u060C \u0627\u0644\u0645\u062A\u0628\u0642\u064A: ${newRemaining} \u062C.${paymentAuditNote}${newPaymentStatus === "OVERPAID" ? ` [\u062A\u0646\u0628\u064A\u0647: \u0633\u062F\u0627\u062F \u0628\u0627\u0644\u0632\u064A\u0627\u062F\u0629 \u0642\u062F\u0631\u0647 ${totalPaid - newCostTotal} \u062C \u0644\u0635\u0627\u0644\u062D \u0627\u0644\u0645\u0635\u0646\u0639]` : ""}`;
    if (databaseUrl) {
      try {
        const client = getPrismaClient();
        if (client) {
          await ensureColumnsReady(client).catch(() => {
          });
          await client.$transaction(async (tx) => {
            if (deleteIdsSet.size > 0) {
              await tx.factoryPayment.deleteMany({
                where: {
                  id: { in: Array.from(deleteIdsSet) },
                  factoryOrderId: currentOrder.id
                }
              });
            }
            for (const updPay of updatedPaymentsToPersist) {
              await tx.factoryPayment.update({
                where: { id: updPay.id },
                data: {
                  amount: updPay.amount,
                  method: updPay.method,
                  paymentType: normalizeFactoryPaymentType(updPay.paymentType),
                  date: updPay.date,
                  notes: updPay.notes ?? null,
                  receiptNumber: updPay.receiptNumber ?? null,
                  updatedAt: now
                }
              });
            }
            for (const addPay of addedPaymentsToPersist) {
              await tx.factoryPayment.create({
                data: {
                  id: addPay.id,
                  factoryOrderId: currentOrder.id,
                  factoryOrderNumber: currentOrder.orderNumber,
                  bookingId: currentOrder.bookingId,
                  bookingCode: currentOrder.bookingCode,
                  amount: addPay.amount,
                  method: addPay.method,
                  paymentType: normalizeFactoryPaymentType(addPay.paymentType),
                  date: addPay.date,
                  notes: addPay.notes ?? null,
                  receiptNumber: addPay.receiptNumber ?? null,
                  recordedBy: addPay.recordedBy,
                  status: addPay.status
                }
              });
            }
            await tx.factoryOrder.update({
              where: { id: currentOrder.id },
              data: {
                version: newVersion,
                eventDate: updatedOrder.eventDate,
                deliveryTime: updatedOrder.deliveryTime,
                deliveryLocation: updatedOrder.deliveryLocation,
                packagingNotes: updatedOrder.packagingNotes,
                itemsJson: JSON.stringify(updatedOrder.items),
                factoryCostTotal: newCostTotal,
                paidAmount: totalPaid,
                remainingAmount: newRemaining,
                paymentStatus: newPaymentStatus,
                updatedAt: now
              }
            });
            await tx.auditLog.create({
              data: {
                id: `al-${Date.now()}-${Math.floor(Math.random() * 1e3)}`,
                bookingId: currentOrder.bookingId,
                bookingCode: currentOrder.bookingCode,
                action: "\u062A\u0639\u062F\u064A\u0644 \u0623\u0645\u0631 \u062A\u0634\u063A\u064A\u0644 \u0627\u0644\u0645\u0635\u0646\u0639 \u0648\u0627\u0644\u062F\u0641\u0639\u0627\u062A",
                performedBy,
                details: auditDetail
              }
            });
          });
        }
      } catch (err) {
        logServerError(err, "db.updateFactoryOrder.prisma");
        throw err;
      }
    }
    memoryDB = loadLocalDB();
    if (!memoryDB.factoryPayments) memoryDB.factoryPayments = [];
    memoryDB.factoryPayments = memoryDB.factoryPayments.filter(
      (p) => p.factoryOrderId !== currentOrder.id && p.factoryOrderNumber !== currentOrder.orderNumber
    );
    memoryDB.factoryPayments.unshift(...resultingPayments);
    const memOrderIdx = memoryDB.factoryOrders.findIndex(
      (o) => o.id === currentOrder.id || o.orderNumber === currentOrder.orderNumber
    );
    if (memOrderIdx !== -1) {
      memoryDB.factoryOrders[memOrderIdx] = updatedOrder;
    } else {
      memoryDB.factoryOrders.unshift(updatedOrder);
    }
    if (!memoryDB.auditLogs) memoryDB.auditLogs = [];
    memoryDB.auditLogs.unshift({
      id: `al-${Date.now()}-${Math.floor(Math.random() * 1e3)}`,
      bookingId: currentOrder.bookingId,
      bookingCode: currentOrder.bookingCode,
      action: paymentDiffParts.length > 0 ? "\u062A\u0639\u062F\u064A\u0644 \u0623\u0645\u0631 \u062A\u0634\u063A\u064A\u0644 \u0627\u0644\u0645\u0635\u0646\u0639 \u0648\u0627\u0644\u062F\u0641\u0639\u0627\u062A" : "\u062A\u0639\u062F\u064A\u0644 \u0623\u0645\u0631 \u062A\u0634\u063A\u064A\u0644 \u0627\u0644\u0645\u0635\u0646\u0639",
      performedBy,
      details: auditDetail,
      timestamp: nowIso
    });
    saveLocalDB(memoryDB);
    return updatedOrder;
  },
  async addAuditLog(log) {
    let bCode = (log.bookingCode || "").trim();
    if (!bCode && log.bookingId) {
      const b = await this.getBookingById(log.bookingId);
      if (b && b.bookingCode) {
        bCode = b.bookingCode.trim();
      }
    }
    if (!bCode) {
      bCode = "SYSTEM";
    }
    const newLog = {
      id: `log-${Date.now()}-${Math.floor(Math.random() * 1e3)}`,
      bookingId: log.bookingId || "",
      bookingCode: bCode,
      action: log.action,
      performedBy: log.performedBy,
      details: log.details,
      timestamp: (/* @__PURE__ */ new Date()).toISOString()
    };
    if (!memoryDB || !Array.isArray(memoryDB.auditLogs)) {
      memoryDB = loadLocalDB();
    }
    memoryDB.auditLogs.unshift(newLog);
    saveLocalDB(memoryDB);
    if (databaseUrl) {
      try {
        const client = getPrismaClient();
        if (client) {
          await client.auditLog.create({
            data: {
              id: newLog.id,
              bookingId: newLog.bookingId || null,
              bookingCode: newLog.bookingCode,
              action: newLog.action,
              performedBy: newLog.performedBy,
              details: newLog.details
            }
          });
        }
      } catch (err) {
        logServerError(err, "db.addAuditLog.prisma");
      }
    }
    return newLog;
  },
  async getAuditLogs(bookingId) {
    const internalCodes = ["MESSENGER_SESSION", "MESSENGER_EVENT"];
    if (databaseUrl) {
      try {
        const client = getPrismaClient();
        if (client) {
          const whereClause = bookingId ? {
            AND: [
              { bookingCode: { notIn: internalCodes } },
              { OR: [{ bookingId }, { bookingCode: bookingId }] }
            ]
          } : { bookingCode: { notIn: internalCodes } };
          const logs = await client.auditLog.findMany({
            where: whereClause,
            orderBy: { timestamp: "desc" },
            take: 50
          });
          if (logs && logs.length > 0) {
            return logs.map((l) => ({
              id: l.id,
              bookingId: l.bookingId || "",
              bookingCode: l.bookingCode || "",
              action: l.action,
              performedBy: l.performedBy,
              details: l.details,
              timestamp: l.timestamp.toISOString()
            }));
          }
        }
      } catch (err) {
        logServerError(err, "db.getAuditLogs.prisma");
      }
    }
    memoryDB = loadLocalDB();
    const visibleLogs = memoryDB.auditLogs.filter((l) => !internalCodes.includes(l.bookingCode));
    if (bookingId) {
      return visibleLogs.filter((l) => l.bookingId === bookingId || l.bookingCode === bookingId);
    }
    return visibleLogs.slice(0, 50);
  },
  async getStats() {
    const bookings = await this.getBookings();
    const totalBookings = bookings.length;
    let totalMeals = 0;
    let totalRevenue = 0;
    let totalFactoryCost = 0;
    let totalCollected = 0;
    bookings.forEach((b) => {
      if (b.status !== "CANCELLED") {
        totalMeals += b.totalMealsCount;
        totalRevenue += b.totalDistributorPrice;
        totalFactoryCost += b.totalFactoryPrice || 0;
        totalCollected += b.paidAmount;
      }
    });
    const totalProfit = totalRevenue - totalFactoryCost;
    const totalOutstanding = Math.max(0, totalRevenue - totalCollected);
    const meals = await this.getMeals(true);
    const factoryOrders = await this.getFactoryOrders();
    return {
      totalBookings,
      totalMeals,
      totalRevenue,
      totalFactoryCost,
      totalProfit,
      totalCollected,
      totalOutstanding,
      activeMealsCount: meals.filter((m) => m.isActive).length,
      factoryOrdersCount: factoryOrders.length
    };
  },
  async verifyAdmin(username, password) {
    if (!username || !password) return null;
    if (databaseUrl) {
      try {
        const client = getPrismaClient();
        if (client) {
          const dbUser = await client.adminUser.findFirst({
            where: {
              OR: [
                { username: { equals: username, mode: "insensitive" } },
                { email: { equals: username, mode: "insensitive" } }
              ]
            }
          });
          if (dbUser) {
            const isValid2 = bcrypt.compareSync(password, dbUser.passwordHash);
            if (isValid2) {
              return {
                id: dbUser.id,
                username: dbUser.username,
                email: dbUser.email,
                name: dbUser.name,
                role: dbUser.role
              };
            }
          }
        }
      } catch (err) {
        logServerError(err, "db.verifyAdmin.prisma");
      }
    }
    memoryDB = loadLocalDB();
    const user = memoryDB.adminUsers.find(
      (u) => u.username.toLowerCase() === username.toLowerCase() || u.email.toLowerCase() === username.toLowerCase()
    );
    if (!user) return null;
    const isValid = bcrypt.compareSync(password, user.passwordHash);
    if (!isValid) return null;
    const { passwordHash, ...safeUser } = user;
    return safeUser;
  },
  async findAdminUser(usernameOrEmail) {
    const clean = (usernameOrEmail || "").trim();
    if (!clean) return null;
    if (databaseUrl) {
      try {
        const client = getPrismaClient();
        if (client) {
          const dbUser = await client.adminUser.findFirst({
            where: {
              OR: [
                { username: { equals: clean, mode: "insensitive" } },
                { email: { equals: clean, mode: "insensitive" } }
              ]
            }
          });
          if (dbUser) {
            return {
              id: dbUser.id,
              username: dbUser.username,
              email: dbUser.email,
              name: dbUser.name,
              role: dbUser.role
            };
          }
        }
      } catch (err) {
        logServerError(err, "db.findAdminUser.prisma");
      }
    }
    memoryDB = loadLocalDB();
    const user = memoryDB.adminUsers.find(
      (u) => u.username.toLowerCase() === clean.toLowerCase() || u.email.toLowerCase() === clean.toLowerCase()
    );
    if (!user) return null;
    const { passwordHash: _ph, ...safeUser } = user;
    return safeUser;
  },
  async updateAdminPassword(username, newPasswordHash, performedBy = "\u0627\u0644\u0625\u062F\u0627\u0631\u0629") {
    const clean = (username || "").trim();
    if (!clean) return false;
    memoryDB = loadLocalDB();
    const user = memoryDB.adminUsers.find(
      (u) => u.username.toLowerCase() === clean.toLowerCase() || u.email.toLowerCase() === clean.toLowerCase()
    );
    let updatedLocal = false;
    if (user) {
      user.passwordHash = newPasswordHash;
      saveLocalDB(memoryDB);
      updatedLocal = true;
    }
    let updatedPg = false;
    if (databaseUrl) {
      try {
        const client = getPrismaClient();
        if (client) {
          const result = await client.adminUser.updateMany({
            where: {
              OR: [
                { username: { equals: clean, mode: "insensitive" } },
                { email: { equals: clean, mode: "insensitive" } }
              ]
            },
            data: {
              passwordHash: newPasswordHash
            }
          });
          if (result.count > 0) {
            updatedPg = true;
          } else if (user) {
            await client.adminUser.upsert({
              where: { username: user.username },
              update: { passwordHash: newPasswordHash },
              create: {
                id: user.id,
                username: user.username,
                email: user.email,
                name: user.name,
                role: user.role,
                passwordHash: newPasswordHash
              }
            });
            updatedPg = true;
          }
        }
      } catch (err) {
        logServerError(err, "db.updateAdminPassword.prisma");
      }
    }
    if (!updatedLocal && !updatedPg) {
      return false;
    }
    await this.addAuditLog({
      bookingId: "",
      bookingCode: "ADMIN_AUTH",
      action: "\u062A\u063A\u064A\u064A\u0631 \u0643\u0644\u0645\u0629 \u0645\u0631\u0648\u0631 \u0627\u0644\u0625\u062F\u0627\u0631\u064A",
      performedBy,
      details: `\u062A\u0645 \u062A\u063A\u064A\u064A\u0631 \u0643\u0644\u0645\u0629 \u0627\u0644\u0645\u0631\u0648\u0631 \u0644\u0644\u0645\u0633\u062A\u062E\u062F\u0645 (${user?.username || clean}) \u0628\u0646\u062C\u0627\u062D\u060C \u0648\u062A\u0634\u0641\u064A\u0631\u0647\u0627 \u0639\u0628\u0631 bcrypt \u0648\u0625\u0644\u063A\u0627\u0621 \u062C\u0645\u064A\u0639 \u0627\u0644\u062C\u0644\u0633\u0627\u062A \u0627\u0644\u0642\u062F\u064A\u0645\u0629 \u0641\u0648\u0631\u0627\u064B.`
    });
    return true;
  },
  // STRICT TEST BOOKING MANAGEMENT: Only bookings with isTest === true can be modified or deleted
  async updateTestBooking(id, updates, performedBy = "\u0627\u0644\u0625\u062F\u0627\u0631\u0629") {
    const cleanId = (id || "").trim();
    if (!cleanId) {
      throw new Error("\u064A\u0631\u062C\u0649 \u062A\u062D\u062F\u064A\u062F \u0627\u0644\u0645\u0639\u0631\u0641 \u0627\u0644\u0623\u0633\u0627\u0633\u064A \u0644\u0644\u062D\u062C\u0632 (bookingId)");
    }
    if (cleanId.startsWith("CLB-")) {
      throw new Error("\u0639\u0645\u0644\u064A\u0627\u062A \u062A\u0639\u062F\u064A\u0644 \u0627\u0644\u062D\u062C\u0632 \u0627\u0644\u062A\u062C\u0631\u064A\u0628\u064A \u062A\u062A\u0637\u0644\u0628 \u0627\u0644\u0645\u0639\u0631\u0641 \u0627\u0644\u0623\u0633\u0627\u0633\u064A bookingId \u0641\u0642\u0637 \u0648\u0644\u0627 \u062A\u0642\u0628\u0644 bookingCode.");
    }
    const booking = await this.getBookingByPrimaryId(cleanId);
    if (!booking) {
      throw new Error("\u0627\u0644\u062D\u062C\u0632 \u063A\u064A\u0631 \u0645\u0648\u062C\u0648\u062F");
    }
    const isTest = Boolean(booking.isTest && booking.bookingCode !== "CLB-2026-5131");
    if (!isTest) {
      throw new Error("\u0645\u0645\u0646\u0648\u0639: \u0644\u0627 \u064A\u0645\u0643\u0646 \u062A\u0639\u062F\u064A\u0644 \u0633\u0648\u0649 \u0627\u0644\u062D\u062C\u0648\u0632\u0627\u062A \u0627\u0644\u062A\u062C\u0631\u064A\u0628\u064A\u0629 \u0641\u0642\u0637 (isTest: true). \u0627\u0644\u062D\u062C\u0648\u0632\u0627\u062A \u0627\u0644\u062D\u0642\u064A\u0642\u064A\u0629 \u0648\u0627\u0644\u062A\u0627\u0631\u064A\u062E\u064A\u0629 \u0645\u062D\u0645\u064A\u0629 \u0628\u0627\u0644\u0643\u0627\u0645\u0644 \u0648\u0644\u0627 \u062A\u0642\u0628\u0644 \u0627\u0644\u062A\u0639\u062F\u064A\u0644 \u0645\u0646 \u0647\u0630\u0627 \u0627\u0644\u0645\u0633\u0627\u0631.");
    }
    memoryDB = loadLocalDB();
    const memIdx = memoryDB.bookings.findIndex((b) => b.id === booking.id);
    const updatedBooking = {
      ...booking,
      ...updates,
      version: booking.version + 1,
      updatedAt: (/* @__PURE__ */ new Date()).toISOString()
    };
    if (memIdx !== -1) {
      memoryDB.bookings[memIdx] = updatedBooking;
      saveLocalDB(memoryDB);
    }
    if (databaseUrl) {
      try {
        const client = getPrismaClient();
        if (client) {
          await client.booking.update({
            where: { id: booking.id },
            data: {
              customerName: updates.customerName ?? booking.customerName,
              customerPhone: updates.customerPhone ?? booking.customerPhone,
              eventName: updates.eventName ?? booking.eventName,
              eventDate: updates.eventDate ?? booking.eventDate,
              deliveryTime: updates.deliveryTime ?? booking.deliveryTime,
              deliveryGovernorate: updates.deliveryGovernorate ?? booking.deliveryGovernorate,
              deliveryAddress: updates.deliveryAddress ?? booking.deliveryAddress,
              notes: updates.notes !== void 0 ? updates.notes : booking.notes,
              status: updates.status ?? booking.status,
              version: updatedBooking.version,
              updatedAt: /* @__PURE__ */ new Date()
            },
            select: { id: true }
          });
        }
      } catch (err) {
        logServerError(err, "db.updateTestBooking.prisma");
      }
    }
    await this.addAuditLog({
      bookingId: booking.id,
      bookingCode: booking.bookingCode,
      action: "\u062A\u0639\u062F\u064A\u0644 \u062D\u062C\u0632 \u062A\u062C\u0631\u064A\u0628\u064A",
      performedBy,
      details: `\u062A\u0645 \u062A\u0639\u062F\u064A\u0644 \u0628\u064A\u0627\u0646\u0627\u062A \u0627\u0644\u062D\u062C\u0632 \u0627\u0644\u062A\u062C\u0631\u064A\u0628\u064A ${booking.bookingCode} (\u0627\u0644\u0625\u0635\u062F\u0627\u0631 v${updatedBooking.version}).`
    });
    return updatedBooking;
  },
  async deleteTestBooking(id, performedBy = "\u0627\u0644\u0625\u062F\u0627\u0631\u0629") {
    const cleanId = (id || "").trim();
    if (!cleanId) {
      throw new Error("\u064A\u0631\u062C\u0649 \u062A\u062D\u062F\u064A\u062F \u0627\u0644\u0645\u0639\u0631\u0641 \u0627\u0644\u0623\u0633\u0627\u0633\u064A \u0644\u0644\u062D\u062C\u0632 (bookingId)");
    }
    if (cleanId.startsWith("CLB-")) {
      throw new Error("\u0639\u0645\u0644\u064A\u0627\u062A \u062D\u0630\u0641 \u0627\u0644\u062D\u062C\u0632 \u0627\u0644\u062A\u062C\u0631\u064A\u0628\u064A \u062A\u062A\u0637\u0644\u0628 \u0627\u0644\u0645\u0639\u0631\u0641 \u0627\u0644\u0623\u0633\u0627\u0633\u064A bookingId \u0641\u0642\u0637 \u0648\u0644\u0627 \u062A\u0642\u0628\u0644 bookingCode.");
    }
    const booking = await this.getBookingByPrimaryId(cleanId);
    if (!booking) {
      throw new Error("\u0627\u0644\u062D\u062C\u0632 \u063A\u064A\u0631 \u0645\u0648\u062C\u0648\u062F");
    }
    if (isStrictlyProtectedBooking(booking)) {
      throw new Error("\u0645\u0645\u0646\u0648\u0639 \u0645\u0646\u0639\u0627\u064B \u0642\u0627\u0637\u0639\u0627\u064B: \u0627\u0644\u062D\u062C\u0632 CLB-2026-5131 \u0644\u0644\u0639\u0645\u064A\u0644 \u0623\u062D\u0645\u062F \u0639\u0635\u0627\u0645 \u0627\u0644\u062F\u064A\u0646 \u062D\u0633\u064A\u0646 \u0647\u0648 \u062D\u062C\u0632 \u062D\u0642\u064A\u0642\u064A \u0645\u0639\u062A\u0645\u062F \u0648\u0645\u062D\u0645\u064A \u062A\u0645\u0627\u0645\u0627\u064B \u0645\u0646 \u0627\u0644\u062D\u0630\u0641.");
    }
    const isTest = Boolean(booking.isTest) || classifyBookingRecord(booking) !== "PROTECTED_REAL";
    if (!isTest) {
      throw new Error("\u0645\u0645\u0646\u0648\u0639 \u0645\u0646\u0639\u0627\u064B \u0628\u0627\u062A\u0627\u064B: \u0644\u0627 \u064A\u0645\u0643\u0646 \u062D\u0630\u0641 \u0633\u0648\u0649 \u0627\u0644\u062D\u062C\u0648\u0632\u0627\u062A \u0627\u0644\u062A\u062C\u0631\u064A\u0628\u064A\u0629 \u0623\u0648 \u0627\u0644\u062A\u0648\u0636\u064A\u062D\u064A\u0629. \u0627\u0644\u062D\u062C\u0648\u0632\u0627\u062A \u0627\u0644\u062D\u0642\u064A\u0642\u064A\u0629 \u0644\u0644\u0639\u0645\u0644\u0627\u0621 \u0645\u062D\u0645\u064A\u0629 \u0648\u0644\u0627 \u064A\u062C\u0648\u0632 \u062D\u0630\u0641\u0647\u0627.");
    }
    const bookingCode = booking.bookingCode;
    const targetId = booking.id;
    if (databaseUrl) {
      try {
        const client = getPrismaClient();
        if (client) {
          await client.$transaction(async (tx) => {
            await tx.bookingItem.deleteMany({ where: { bookingId: targetId } });
            await tx.payment.deleteMany({ where: { bookingId: targetId } });
            await tx.factoryPayment.deleteMany({ where: { factoryOrder: { bookingId: targetId } } });
            await tx.factoryOrder.deleteMany({ where: { bookingId: targetId } });
            await tx.auditLog.deleteMany({ where: { bookingId: targetId } });
            await tx.booking.delete({ where: { id: targetId }, select: { id: true } });
          });
        }
      } catch (err) {
        logServerError(err, "db.deleteTestBooking.prisma");
      }
    }
    memoryDB = loadLocalDB();
    memoryDB.bookings = memoryDB.bookings.filter((b) => b.id !== targetId);
    memoryDB.payments = memoryDB.payments.filter((p) => p.bookingId !== targetId);
    const removedOrderIds = new Set(
      (memoryDB.factoryOrders || []).filter((fo) => fo.bookingId === targetId).map((fo) => fo.id)
    );
    memoryDB.factoryOrders = memoryDB.factoryOrders.filter((fo) => fo.bookingId !== targetId);
    if (memoryDB.factoryPayments) {
      memoryDB.factoryPayments = memoryDB.factoryPayments.filter((fp) => !removedOrderIds.has(fp.factoryOrderId));
    }
    saveLocalDB(memoryDB);
    await this.addAuditLog({
      bookingId: "",
      bookingCode,
      action: "\u062D\u0630\u0641 \u062D\u062C\u0632 \u062A\u062C\u0631\u064A\u0628\u064A",
      performedBy,
      details: `\u062A\u0645 \u062D\u0630\u0641 \u0627\u0644\u062D\u062C\u0632 \u0627\u0644\u062A\u062C\u0631\u064A\u0628\u064A \u0631\u0642\u0645 ${bookingCode} \u0628\u0643\u0627\u0641\u0629 \u0628\u0646\u0648\u062F\u0647 \u0627\u0644\u062A\u062C\u0631\u064A\u0628\u064A\u0629 \u0628\u0639\u062F \u0627\u0644\u062A\u0623\u0643\u064A\u062F \u0627\u0644\u0635\u0631\u064A\u062D.`
    });
    return { success: true, bookingCode };
  },
  /**
   * Delete an explicitly CANCELLED booking individually.
   * Strictly enforces:
   * - bookingId primary key only (rejects bookingCode)
   * - booking.status === 'CANCELLED' (strictly rejects all active statuses)
   * - Absolute refusal if booking is CLB-2026-5131
   * - No active financial payments or obligations (paidAmount === 0 and no valid payments)
   * - No active factory payments
   * - Cascade cleanup and full audit trail
   */
  async deleteCancelledBooking(id, performedBy = "\u0627\u0644\u0625\u062F\u0627\u0631\u0629") {
    const cleanId = (id || "").trim();
    if (!cleanId) {
      throw new Error("\u064A\u0631\u062C\u0649 \u062A\u062D\u062F\u064A\u062F \u0627\u0644\u0645\u0639\u0631\u0641 \u0627\u0644\u0623\u0633\u0627\u0633\u064A \u0644\u0644\u062D\u062C\u0632 (bookingId)");
    }
    if (cleanId.startsWith("CLB-")) {
      throw new Error("\u0639\u0645\u0644\u064A\u0627\u062A \u062D\u0630\u0641 \u0627\u0644\u062D\u062C\u0632 \u062A\u062A\u0637\u0644\u0628 \u0627\u0644\u0645\u0639\u0631\u0641 \u0627\u0644\u0623\u0633\u0627\u0633\u064A bookingId \u0641\u0642\u0637 \u0648\u0644\u0627 \u062A\u0642\u0628\u0644 bookingCode \u0644\u0645\u0646\u0639 \u062A\u062F\u0627\u062E\u0644 \u0627\u0644\u0633\u062C\u0644\u0627\u062A.");
    }
    const booking = await this.getBookingByPrimaryId(cleanId);
    if (!booking) {
      throw new Error("\u0627\u0644\u062D\u062C\u0632 \u0627\u0644\u0645\u0637\u0644\u0648\u0628 \u062D\u0630\u0641\u0647 \u063A\u064A\u0631 \u0645\u0648\u062C\u0648\u062F");
    }
    if (isStrictlyProtectedBooking(booking)) {
      throw new Error("\u0645\u0645\u0646\u0648\u0639 \u0645\u0646\u0639\u0627\u064B \u0642\u0627\u0637\u0639\u0627\u064B: \u0627\u0644\u062D\u062C\u0632 CLB-2026-5131 \u0644\u0644\u0639\u0645\u064A\u0644 \u0623\u062D\u0645\u062F \u0639\u0635\u0627\u0645 \u0627\u0644\u062F\u064A\u0646 \u062D\u0633\u064A\u0646 \u0647\u0648 \u062D\u062C\u0632 \u062D\u0642\u064A\u0642\u064A \u0645\u0639\u062A\u0645\u062F \u0648\u0645\u062D\u0645\u064A \u0646\u0647\u0627\u0626\u064A\u0627\u064B \u0645\u0646 \u0623\u064A \u062D\u0630\u0641.");
    }
    if (booking.status !== "CANCELLED") {
      throw new Error(`\u0644\u0627 \u064A\u0645\u0643\u0646 \u062D\u0630\u0641 \u0647\u0630\u0627 \u0627\u0644\u062D\u062C\u0632: \u062E\u0627\u0635\u064A\u0629 \u0627\u0644\u062D\u0630\u0641 \u0645\u062E\u0635\u0635\u0629 \u062D\u0635\u0631\u064A\u0627\u064B \u0644\u0644\u062D\u062C\u0648\u0632\u0627\u062A \u0627\u0644\u0645\u0644\u063A\u0627\u0629 (CANCELLED). \u062D\u0627\u0644\u0629 \u0627\u0644\u062D\u062C\u0632 \u0627\u0644\u062D\u0627\u0644\u064A\u0629: (${booking.status}) \u0648\u0647\u0648 \u0645\u062D\u0645\u064A \u062A\u0645\u0627\u0645\u0627\u064B \u0645\u0646 \u0627\u0644\u062D\u0630\u0641.`);
    }
    const validPayments = (booking.payments || []).filter((p) => p.status !== "CANCELLED" && p.amount > 0);
    if (validPayments.length > 0 || booking.paidAmount && booking.paidAmount > 0) {
      throw new Error(`\u0644\u0627 \u064A\u0645\u0643\u0646 \u062D\u0630\u0641 \u0627\u0644\u062D\u062C\u0632 \u0644\u0648\u062C\u0648\u062F \u0645\u062F\u0641\u0648\u0639\u0627\u062A \u0645\u0627\u0644\u064A\u0629 \u0645\u0633\u062C\u0644\u0629 \u0628\u0642\u064A\u0645\u0629 (${booking.paidAmount} \u062C.\u0645). \u064A\u062C\u0628 \u0625\u0644\u063A\u0627\u0621 \u0648\u062A\u0633\u0648\u064A\u0629 \u0627\u0644\u062F\u0641\u0639\u0627\u062A \u0627\u0644\u0645\u0627\u0644\u064A\u0629 \u0623\u0648\u0644\u0627\u064B \u0623\u0648 \u0627\u0644\u0625\u0628\u0642\u0627\u0621 \u0639\u0644\u0649 \u0627\u0644\u0633\u062C\u0644 \u0644\u0644\u0623\u063A\u0631\u0627\u0636 \u0627\u0644\u0645\u062D\u0627\u0633\u0628\u064A\u0629.`);
    }
    const factoryOrdersWithPaid = (booking.factoryOrders || []).filter((fo) => (fo.paidToFactoryAmount || 0) > 0);
    if (factoryOrdersWithPaid.length > 0) {
      throw new Error("\u0644\u0627 \u064A\u0645\u0643\u0646 \u062D\u0630\u0641 \u0627\u0644\u062D\u062C\u0632 \u0644\u0627\u0631\u062A\u0628\u0627\u0637\u0647 \u0628\u0623\u0645\u0631 \u062A\u0634\u063A\u064A\u0644 \u0645\u0635\u0646\u0639 \u0639\u0644\u064A\u0647 \u0645\u062F\u0641\u0648\u0639\u0627\u062A \u0645\u0633\u062F\u062F\u0629 \u0644\u0644\u0645\u0635\u0646\u0639. \u064A\u0631\u062C\u0649 \u062A\u0633\u0648\u064A\u0629 \u0633\u062C\u0644\u0627\u062A \u0627\u0644\u0645\u0635\u0646\u0639 \u0623\u0648\u0644\u0627\u064B.");
    }
    const bookingCode = booking.bookingCode;
    const targetId = booking.id;
    if (databaseUrl) {
      try {
        const client = getPrismaClient();
        if (client) {
          await client.$transaction(async (tx) => {
            await tx.bookingItem.deleteMany({ where: { bookingId: targetId } });
            await tx.payment.deleteMany({ where: { bookingId: targetId } });
            await tx.factoryPayment.deleteMany({ where: { factoryOrder: { bookingId: targetId } } });
            await tx.factoryOrder.deleteMany({ where: { bookingId: targetId } });
            await tx.auditLog.deleteMany({ where: { bookingId: targetId } });
            await tx.booking.delete({ where: { id: targetId }, select: { id: true } });
          });
        }
      } catch (err) {
        logServerError(err, "db.deleteCancelledBooking.prisma");
        throw new Error(`\u0641\u0634\u0644 \u062D\u0630\u0641 \u0627\u0644\u062D\u062C\u0632 \u0641\u064A \u0642\u0627\u0639\u062F\u0629 \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A: ${err?.message || "\u062E\u0637\u0623 \u063A\u064A\u0631 \u0645\u062A\u0648\u0642\u0639"}`);
      }
    }
    memoryDB = loadLocalDB();
    memoryDB.bookings = memoryDB.bookings.filter((b) => b.id !== targetId);
    memoryDB.payments = memoryDB.payments.filter((p) => p.bookingId !== targetId);
    const removedOrderIds = new Set(
      (memoryDB.factoryOrders || []).filter((fo) => fo.bookingId === targetId).map((fo) => fo.id)
    );
    memoryDB.factoryOrders = memoryDB.factoryOrders.filter((fo) => fo.bookingId !== targetId);
    if (memoryDB.factoryPayments) {
      memoryDB.factoryPayments = memoryDB.factoryPayments.filter((fp) => !removedOrderIds.has(fp.factoryOrderId));
    }
    saveLocalDB(memoryDB);
    await this.addAuditLog({
      bookingId: "",
      bookingCode,
      action: "\u062D\u0630\u0641 \u062D\u062C\u0632 \u0645\u0644\u063A\u064A",
      performedBy,
      details: `\u062A\u0645 \u062D\u0630\u0641 \u0627\u0644\u062D\u062C\u0632 \u0627\u0644\u0645\u0644\u063A\u064A \u0631\u0642\u0645 ${bookingCode} (\u0627\u0644\u0645\u0639\u0631\u0641: ${targetId}) \u0646\u0647\u0627\u0626\u064A\u0627\u064B \u0628\u0648\u0627\u0633\u0637\u0629 (${performedBy}) \u0628\u0639\u062F \u0627\u0644\u062A\u062D\u0642\u0642 \u0645\u0646 \u062E\u0644\u0648\u0647 \u0645\u0646 \u0623\u064A \u0645\u062F\u0641\u0648\u0639\u0627\u062A \u0645\u0627\u0644\u064A\u0629.`
    });
    return {
      success: true,
      bookingCode,
      message: `\u062A\u0645 \u062D\u0630\u0641 \u0627\u0644\u062D\u062C\u0632 \u0627\u0644\u0645\u0644\u063A\u064A \u0631\u0642\u0645 ${bookingCode} \u0628\u0646\u062C\u0627\u062D.`
    };
  },
  /**
   * Bulk Delete CANCELLED Bookings.
   * Safe iteration validating each booking independently.
   */
  async deleteBatchCancelledBookings(ids, performedBy = "\u0627\u0644\u0625\u062F\u0627\u0631\u0629") {
    if (!Array.isArray(ids) || ids.length === 0) {
      throw new Error("\u064A\u0631\u062C\u0649 \u062A\u062D\u062F\u064A\u062F \u0642\u0627\u0626\u0645\u0629 \u0645\u0639\u0631\u0651\u0641\u0627\u062A \u0627\u0644\u062D\u062C\u0648\u0632\u0627\u062A \u0627\u0644\u0645\u0644\u063A\u0627\u0629 \u0627\u0644\u0645\u0637\u0644\u0648\u0628 \u062D\u0630\u0641\u0647\u0627");
    }
    const deletedCodes = [];
    const skipped = [];
    for (const rawId of ids) {
      const cleanId = (rawId || "").trim();
      if (!cleanId || cleanId.startsWith("CLB-")) {
        skipped.push({ id: rawId, reason: "\u0627\u0644\u0645\u0639\u0631\u0641 \u063A\u064A\u0631 \u0635\u0627\u0644\u062D \u0623\u0648 \u062A\u0645 \u062A\u0645\u0631\u064A\u0631 \u0643\u0648\u062F \u0627\u0644\u062D\u062C\u0632 \u0628\u062F\u0644\u0627\u064B \u0645\u0646 bookingId" });
        continue;
      }
      try {
        const res = await this.deleteCancelledBooking(cleanId, performedBy);
        deletedCodes.push(res.bookingCode);
      } catch (err) {
        skipped.push({ id: cleanId, reason: err.message || "\u0641\u0634\u0644 \u0627\u0644\u062D\u0630\u0641" });
      }
    }
    if (deletedCodes.length > 0) {
      await this.addAuditLog({
        bookingId: "",
        bookingCode: "SYSTEM",
        action: "\u062D\u0630\u0641 \u062C\u0645\u0627\u0639\u064A \u0644\u062D\u062C\u0648\u0632\u0627\u062A \u0645\u0644\u063A\u0627\u0629",
        performedBy,
        details: `\u0642\u0627\u0645 (${performedBy}) \u0628\u0639\u0645\u0644\u064A\u0629 \u062D\u0630\u0641 \u062C\u0645\u0627\u0639\u064A \u0644\u062D\u062C\u0648\u0632\u0627\u062A \u0645\u0644\u063A\u0627\u0629: \u062A\u0645 \u062D\u0630\u0641 (${deletedCodes.length}) \u062D\u062C\u0632 \u0628\u0646\u062C\u0627\u062D [${deletedCodes.join(", ")}]\u060C \u0648\u062A\u062E\u0637\u064A (${skipped.length}) \u062D\u062C\u0632 \u0644\u0623\u0633\u0628\u0627\u0628 \u0623\u0645\u0646\u064A\u0629 \u0623\u0648 \u0645\u0627\u0644\u064A\u0629.`
      });
    }
    return {
      success: true,
      totalRequested: ids.length,
      deletedCount: deletedCodes.length,
      deletedCodes,
      skipped
    };
  },
  /**
   * Database Inventory & Pre-Deletion Scan
   * Categorizes all records into:
   * 1. PROTECTED_REAL (CLB-2026-5131)
   * 2. CONFIRMED_TEST (explicit isTest = true or test names/phones)
   * 3. LEGACY_DEMO (mock demo seed records)
   * 4. CANCELLED (all cancelled bookings)
   */
  async getDatabaseInventory() {
    const all = await this.getBookings();
    const protectedBookings = [];
    const confirmedTestBookings = [];
    const legacyDemoBookings = [];
    const cancelledBookings = [];
    const enrichedAll = [];
    for (const b of all) {
      const cat = classifyBookingRecord(b);
      enrichedAll.push({ ...b, classification: cat });
      if (cat === "PROTECTED_REAL") {
        protectedBookings.push(b);
      } else if (cat === "CONFIRMED_TEST") {
        confirmedTestBookings.push(b);
      } else {
        legacyDemoBookings.push(b);
      }
      if (b.status === "CANCELLED" && cat !== "PROTECTED_REAL") {
        cancelledBookings.push(b);
      }
    }
    return {
      summary: {
        total: all.length,
        protectedReal: protectedBookings.length,
        confirmedTest: confirmedTestBookings.length,
        legacyDemo: legacyDemoBookings.length,
        cancelled: cancelledBookings.length
      },
      protectedBookings,
      confirmedTestBookings,
      legacyDemoBookings,
      cancelledBookings,
      allBookings: enrichedAll
    };
  },
  /**
   * Permanent Cascade Deletion for Test & Demo Bookings
   * Removes from PostgreSQL tables and JSON storage with 100% cascade.
   * Strictly enforces exclusion and hard refusal for CLB-2026-5131.
   */
  async deleteBookingsPermanently(bookingIds, performedBy = "\u0627\u0644\u0625\u062F\u0627\u0631\u0629") {
    if (!Array.isArray(bookingIds) || bookingIds.length === 0) {
      throw new Error("\u064A\u0631\u062C\u0649 \u062A\u062D\u062F\u064A\u062F \u0645\u0639\u0631\u0641\u0627\u062A \u0627\u0644\u062D\u062C\u0648\u0632\u0627\u062A \u0627\u0644\u0645\u0637\u0644\u0648\u0628 \u062D\u0630\u0641\u0647\u0627 \u0646\u0647\u0627\u0626\u064A\u0627\u064B");
    }
    const deletedCodes = [];
    const skipped = [];
    const idsToDelete = [];
    const bookingsToDelete = [];
    for (const rawId of bookingIds) {
      const cleanId = (rawId || "").trim();
      if (!cleanId) continue;
      const booking = await this.resolveBookingAnyIdentifier(cleanId);
      if (!booking) {
        skipped.push({ id: cleanId, reason: "\u0627\u0644\u062D\u062C\u0632 \u063A\u064A\u0631 \u0645\u0648\u062C\u0648\u062F \u0641\u064A \u0642\u0627\u0639\u062F\u0629 \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A" });
        continue;
      }
      if (isStrictlyProtectedBooking(booking)) {
        skipped.push({
          id: booking.id,
          code: booking.bookingCode,
          reason: "\u0645\u062D\u0638\u0648\u0631 \u062A\u0645\u0627\u0645\u0627\u064B: \u0627\u0644\u062D\u062C\u0632 CLB-2026-5131 \u0647\u0648 \u062D\u062C\u0632 \u062D\u0642\u064A\u0642\u064A \u0645\u0639\u062A\u0645\u062F \u0644\u0644\u0639\u0645\u064A\u0644 \u0623\u062D\u0645\u062F \u0639\u0635\u0627\u0645 \u0627\u0644\u062F\u064A\u0646 \u0648\u0645\u062D\u0645\u064A \u0646\u0647\u0627\u0626\u064A\u0627\u064B \u0645\u0646 \u0623\u064A \u062D\u0630\u0641 \u0623\u0648 \u062A\u0639\u062F\u064A\u0644."
        });
        continue;
      }
      if (!idsToDelete.includes(booking.id)) {
        idsToDelete.push(booking.id);
        deletedCodes.push(booking.bookingCode);
        bookingsToDelete.push(booking);
      }
    }
    if (idsToDelete.length === 0) {
      const remaining2 = (await this.getBookings()).length;
      return {
        success: true,
        totalRequested: bookingIds.length,
        deletedCount: 0,
        deletedCodes: [],
        skipped,
        remainingCount: remaining2
      };
    }
    for (const b of bookingsToDelete) {
      const activePayments = (b.payments || []).filter((p) => p.status === "VALID");
      const paidTotal = activePayments.reduce((acc, p) => acc + Number(p.amount), 0);
      const ordersCount = (b.factoryOrders || []).length;
      const archiveSummary = `[\u0623\u0631\u0634\u0641\u0629 \u0648\u062A\u0648\u062B\u064A\u0642 \u0642\u0628\u0644 \u0627\u0644\u062D\u0630\u0641 \u0627\u0644\u0646\u0647\u0627\u0626\u064A]: \u062A\u0645 \u062D\u0630\u0641 \u0627\u0644\u062D\u062C\u0632 (${b.bookingCode}) \u0646\u0647\u0627\u0626\u064A\u0627\u064B \u0628\u0648\u0627\u0633\u0637\u0629 (${performedBy}). \u062A\u0641\u0627\u0635\u064A\u0644 \u0627\u0644\u0639\u0645\u064A\u0644: ${b.customerName} (${b.customerPhone})\u060C \u0627\u0644\u062D\u0627\u0644\u0629: ${b.status}\u060C \u0625\u062C\u0645\u0627\u0644\u064A \u0627\u0644\u0648\u062C\u0628\u0627\u062A: ${b.totalMealsCount} \u0648\u062C\u0628\u0629\u060C \u0625\u062C\u0645\u0627\u0644\u064A \u0627\u0644\u0642\u064A\u0645\u0629: ${b.totalDistributorPrice} \u062C\u060C \u0627\u0644\u0645\u0633\u062F\u062F: ${paidTotal} \u062C (${activePayments.length} \u062F\u0641\u0639\u0627\u062A)\u060C \u0623\u0648\u0627\u0645\u0631 \u0627\u0644\u0645\u0635\u0646\u0639: ${ordersCount}. \u0633\u062C\u0644 \u0627\u0644\u0645\u0631\u0627\u062C\u0639\u0629 \u0645\u062D\u0641\u0648\u0638 \u0628\u0627\u0644\u0643\u0627\u0645\u0644 \u0644\u0644\u0623\u063A\u0631\u0627\u0636 \u0627\u0644\u0645\u062D\u0627\u0633\u0628\u064A\u0629.`;
      await this.addAuditLog({
        bookingId: "",
        bookingCode: b.bookingCode,
        action: "\u062D\u0630\u0641 \u062D\u062C\u0632 \u0646\u0647\u0627\u0626\u064A\u0627\u064B \u0648\u0623\u0631\u0634\u0641\u062A\u0647",
        performedBy,
        details: archiveSummary
      });
    }
    if (databaseUrl) {
      try {
        const client = getPrismaClient();
        if (client) {
          await client.$transaction(async (tx) => {
            await tx.auditLog.updateMany({
              where: { bookingId: { in: idsToDelete } },
              data: { bookingId: null }
            });
            await tx.bookingItem.deleteMany({ where: { bookingId: { in: idsToDelete } } });
            await tx.payment.deleteMany({ where: { bookingId: { in: idsToDelete } } });
            await tx.factoryPayment.deleteMany({ where: { factoryOrder: { bookingId: { in: idsToDelete } } } });
            await tx.factoryOrder.deleteMany({ where: { bookingId: { in: idsToDelete } } });
            await tx.booking.deleteMany({ where: { id: { in: idsToDelete } } });
          });
        }
      } catch (err) {
        logServerError(err, "db.deleteBookingsPermanently.prisma");
      }
    }
    memoryDB = loadLocalDB();
    const idSet = new Set(idsToDelete);
    memoryDB.bookings = memoryDB.bookings.filter((b) => !idSet.has(b.id));
    memoryDB.payments = memoryDB.payments.filter((p) => !idSet.has(p.bookingId));
    const removedOrderIds = new Set(
      (memoryDB.factoryOrders || []).filter((fo) => idSet.has(fo.bookingId)).map((fo) => fo.id)
    );
    memoryDB.factoryOrders = memoryDB.factoryOrders.filter((fo) => !idSet.has(fo.bookingId));
    if (memoryDB.factoryPayments) {
      memoryDB.factoryPayments = memoryDB.factoryPayments.filter((fp) => !removedOrderIds.has(fp.factoryOrderId));
    }
    for (const log of memoryDB.auditLogs) {
      if (log.bookingId && idSet.has(log.bookingId)) {
        log.bookingId = "";
      }
    }
    saveLocalDB(memoryDB);
    const remaining = (await this.getBookings()).length;
    return {
      success: true,
      totalRequested: bookingIds.length,
      deletedCount: deletedCodes.length,
      deletedCodes,
      skipped,
      remainingCount: remaining
    };
  },
  async updateBookingByAdmin(id, updates, performedBy = "\u0627\u0644\u0625\u062F\u0627\u0631\u0629") {
    const cleanId = (id || "").trim();
    if (!cleanId) {
      throw new Error("\u064A\u0631\u062C\u0649 \u062A\u062D\u062F\u064A\u062F \u0645\u0639\u0631\u0641 \u0627\u0644\u062D\u062C\u0632 \u0623\u0648 \u0643\u0648\u062F \u0627\u0644\u062D\u062C\u0632");
    }
    const booking = await this.resolveBookingAnyIdentifier(cleanId);
    if (!booking) {
      throw new Error(`\u062A\u0639\u0630\u0631 \u0627\u0644\u0639\u062B\u0648\u0631 \u0639\u0644\u0649 \u0633\u062C\u0644 \u0627\u0644\u062D\u062C\u0632 \u0641\u064A \u0642\u0627\u0639\u062F\u0629 \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A (\u0627\u0644\u0645\u0639\u0631\u0651\u0641 \u0623\u0648 \u0627\u0644\u0643\u0648\u062F: "${cleanId}")`);
    }
    const meals = await this.getMeals(true);
    const mealsMap = new Map(meals.map((m) => [m.code, m]));
    let validatedItems = booking.items;
    let totalMealsCount = booking.totalMealsCount;
    let totalDistributorPrice = booking.totalDistributorPrice;
    let totalFactoryPrice = booking.totalFactoryPrice || 0;
    let profitMargin = booking.profitMargin || 0;
    let remainingAmount = booking.remainingAmount;
    if (updates.items && Array.isArray(updates.items)) {
      if (updates.items.length === 0) {
        throw new Error("\u064A\u062C\u0628 \u0623\u0646 \u064A\u062D\u062A\u0648\u064A \u0627\u0644\u062D\u062C\u0632 \u0639\u0644\u0649 \u0635\u0646\u0641 \u0648\u0627\u062D\u062F \u0639\u0644\u0649 \u0627\u0644\u0623\u0642\u0644");
      }
      totalMealsCount = 0;
      totalDistributorPrice = 0;
      totalFactoryPrice = 0;
      validatedItems = updates.items.map((item) => {
        const meal = mealsMap.get(item.mealCode);
        if (!meal) {
          throw new Error(`\u0627\u0644\u0648\u062C\u0628\u0629 ${item.mealCode} \u063A\u064A\u0631 \u0645\u0648\u062C\u0648\u062F\u0629 \u0641\u064A \u0627\u0644\u0645\u0646\u064A\u0648 \u0627\u0644\u0645\u0639\u062A\u0645\u062F`);
        }
        const quantity = Math.max(1, Math.floor(item.quantity));
        totalMealsCount += quantity;
        const baseDistributorPrice = meal.distributorPrice;
        const baseFactoryPrice = meal.factoryPrice || 0;
        const sweetOpt = item.orientalSweetOption || "none";
        let orientalSweetDistributorDelta = 0;
        let orientalSweetFactoryDelta = 0;
        let sweetLabel = "\u0628\u062F\u0648\u0646 \u0642\u0637\u0639\u0629 \u0634\u0631\u0642\u064A";
        if (sweetOpt === "add_with_juice") {
          orientalSweetDistributorDelta = 20;
          orientalSweetFactoryDelta = 10;
          sweetLabel = "\u0625\u0636\u0627\u0641\u0629 \u0642\u0637\u0639\u0629 \u0634\u0631\u0642\u064A \u0645\u0639 \u0627\u0644\u0639\u0635\u064A\u0631 (+20 \u062C)";
        } else if (sweetOpt === "replace_juice") {
          orientalSweetDistributorDelta = 15;
          orientalSweetFactoryDelta = 5;
          sweetLabel = "\u0627\u0633\u062A\u0628\u062F\u0627\u0644 \u0627\u0644\u0639\u0635\u064A\u0631 \u0628\u0642\u0637\u0639\u0629 \u0634\u0631\u0642\u064A (+15 \u062C)";
        }
        let distributorDrinkDelta = 0;
        let factoryDrinkDelta = 0;
        if (sweetOpt !== "replace_juice" && meal.hasJuice) {
          if (item.drinkOption === "no_juice") {
            distributorDrinkDelta = -CELEBRE_CONFIG.drinkAdjustments.noJuiceDiscount;
            factoryDrinkDelta = -FACTORY_PEPSI_ACCOUNTING.totalJuiceDeduction;
          } else if (item.drinkOption === "pepsi") {
            distributorDrinkDelta = CELEBRE_CONFIG.drinkAdjustments.pepsiExtra;
            factoryDrinkDelta = FACTORY_PEPSI_ACCOUNTING.netAdjustment;
          }
        }
        const unitDistributorPrice = Math.max(0, baseDistributorPrice + distributorDrinkDelta + orientalSweetDistributorDelta);
        const unitFactoryPrice = Math.max(0, baseFactoryPrice + factoryDrinkDelta + orientalSweetFactoryDelta);
        const itemTotalDistributor = unitDistributorPrice * quantity;
        const itemTotalFactory = unitFactoryPrice * quantity;
        totalDistributorPrice += itemTotalDistributor;
        totalFactoryPrice += itemTotalFactory;
        return {
          mealId: meal.id,
          mealCode: meal.code,
          mealName: meal.name,
          category: meal.category,
          ingredients: meal.ingredients,
          quantity,
          drinkOption: item.drinkOption,
          orientalSweetOption: sweetOpt,
          orientalSweetLabel: sweetLabel,
          baseDistributorPrice,
          unitDistributorPrice,
          totalDistributorPrice: itemTotalDistributor,
          baseFactoryPrice,
          factoryDrinkAdjustment: factoryDrinkDelta,
          factoryOrientalSweetAdjustment: orientalSweetFactoryDelta,
          unitFactoryPrice,
          totalFactoryPrice: itemTotalFactory
        };
      });
      profitMargin = totalDistributorPrice - totalFactoryPrice;
      remainingAmount = Math.max(0, totalDistributorPrice - booking.paidAmount);
    }
    const targetStatus = updates.status || booking.status;
    if ((targetStatus === "CONFIRMED" || targetStatus === "IN_PRODUCTION") && totalMealsCount < 50) {
      throw new Error(`\u0644\u0627 \u064A\u0645\u0643\u0646 \u0627\u0639\u062A\u0645\u0627\u062F \u0627\u0644\u062D\u062C\u0632 \u0623\u0648 \u0646\u0642\u0644\u0647 \u0644\u0644\u062A\u0634\u063A\u064A\u0644 \u0628\u0643\u0645\u064A\u0629 \u062A\u0642\u0644 \u0639\u0646 50 \u0648\u062C\u0628\u0629 (\u0627\u0644\u0643\u0645\u064A\u0629 \u0627\u0644\u0625\u062C\u0645\u0627\u0644\u064A\u0629 \u0627\u0644\u062D\u0627\u0644\u064A\u0629: ${totalMealsCount} \u0648\u062C\u0628\u0629). \u064A\u0631\u062C\u0649 \u062A\u0639\u062F\u064A\u0644 \u0627\u0644\u0643\u0645\u064A\u0627\u062A \u0623\u0648\u0644\u0627\u064B.`);
    }
    const updatedBooking = {
      ...booking,
      customerName: updates.customerName !== void 0 ? updates.customerName.trim() : booking.customerName,
      customerPhone: updates.customerPhone !== void 0 ? updates.customerPhone.trim() : booking.customerPhone,
      customerWhatsapp: updates.customerWhatsapp !== void 0 ? updates.customerWhatsapp.trim() : booking.customerWhatsapp,
      preferredContact: updates.preferredContact || booking.preferredContact,
      eventName: updates.eventName !== void 0 ? updates.eventName.trim() : booking.eventName,
      eventDate: updates.eventDate || booking.eventDate,
      deliveryTime: updates.deliveryTime || booking.deliveryTime,
      deliveryGovernorate: updates.deliveryGovernorate || booking.deliveryGovernorate,
      deliveryAddress: updates.deliveryAddress !== void 0 ? updates.deliveryAddress.trim() : booking.deliveryAddress,
      notes: updates.notes !== void 0 ? updates.notes.trim() : booking.notes,
      status: targetStatus,
      statusNotes: updates.statusNotes !== void 0 ? updates.statusNotes : booking.statusNotes,
      items: validatedItems,
      totalMealsCount,
      totalDistributorPrice,
      totalFactoryPrice,
      profitMargin,
      remainingAmount,
      version: booking.version + 1,
      updatedAt: (/* @__PURE__ */ new Date()).toISOString()
    };
    memoryDB = loadLocalDB();
    const memIdx = memoryDB.bookings.findIndex((b) => b.id === booking.id);
    if (memIdx !== -1) {
      memoryDB.bookings[memIdx] = updatedBooking;
      saveLocalDB(memoryDB);
    }
    if (databaseUrl) {
      try {
        const client = getPrismaClient();
        if (client) {
          await client.booking.update({
            where: { id: booking.id },
            data: {
              customerName: updatedBooking.customerName,
              customerPhone: updatedBooking.customerPhone,
              customerWhatsapp: updatedBooking.customerWhatsapp,
              preferredContact: updatedBooking.preferredContact,
              eventName: updatedBooking.eventName,
              eventDate: updatedBooking.eventDate,
              deliveryTime: updatedBooking.deliveryTime,
              deliveryGovernorate: updatedBooking.deliveryGovernorate,
              deliveryAddress: updatedBooking.deliveryAddress,
              notes: updatedBooking.notes,
              status: updatedBooking.status,
              statusNotes: updatedBooking.statusNotes,
              totalMealsCount: updatedBooking.totalMealsCount,
              totalDistributorPrice: updatedBooking.totalDistributorPrice,
              totalFactoryPrice: updatedBooking.totalFactoryPrice,
              profitMargin: updatedBooking.profitMargin,
              remainingAmount: updatedBooking.remainingAmount,
              version: updatedBooking.version,
              updatedAt: /* @__PURE__ */ new Date()
            },
            select: { id: true }
          });
          if (updates.items && Array.isArray(updates.items)) {
            await client.bookingItem.deleteMany({ where: { bookingId: booking.id } });
            await client.bookingItem.createMany({
              data: validatedItems.map((it) => ({
                bookingId: booking.id,
                mealId: it.mealId,
                mealCode: it.mealCode,
                mealName: it.mealName,
                category: it.category,
                ingredients: it.ingredients,
                quantity: it.quantity,
                drinkOption: it.drinkOption,
                orientalSweetOption: it.orientalSweetOption || "none",
                baseDistributorPrice: it.baseDistributorPrice,
                unitDistributorPrice: it.unitDistributorPrice,
                totalDistributorPrice: it.totalDistributorPrice,
                baseFactoryPrice: it.baseFactoryPrice,
                unitFactoryPrice: it.unitFactoryPrice,
                totalFactoryPrice: it.totalFactoryPrice
              }))
            });
          }
        }
      } catch (err) {
        logServerError(err, "db.updateBookingByAdmin.prisma");
      }
    }
    await this.addAuditLog({
      bookingId: booking.id,
      bookingCode: booking.bookingCode,
      action: "\u062A\u0639\u062F\u064A\u0644 \u062D\u062C\u0632 \u0628\u0648\u0627\u0633\u0637\u0629 \u0627\u0644\u0625\u062F\u0627\u0631\u0629",
      performedBy,
      details: `\u062A\u0645 \u062A\u0639\u062F\u064A\u0644 \u0628\u064A\u0627\u0646\u0627\u062A \u0627\u0644\u062D\u062C\u0632 ${booking.bookingCode} (\u0627\u0644\u0625\u0635\u062F\u0627\u0631 v${updatedBooking.version}). \u0625\u062C\u0645\u0627\u0644\u064A \u0627\u0644\u0648\u062C\u0628\u0627\u062A: ${totalMealsCount}\u060C \u0625\u062C\u0645\u0627\u0644\u064A \u0627\u0644\u0642\u064A\u0645\u0629: ${totalDistributorPrice} \u062C.`
    });
    return updatedBooking;
  },
  async confirmBooking(id, performedBy = "\u0627\u0644\u0625\u062F\u0627\u0631\u0629") {
    const cleanId = (id || "").trim();
    if (!cleanId) {
      throw new Error("\u064A\u0631\u062C\u0649 \u062A\u062D\u062F\u064A\u062F \u0627\u0644\u0645\u0639\u0631\u0641 \u0627\u0644\u0623\u0633\u0627\u0633\u064A \u0644\u0644\u062D\u062C\u0632 (bookingId)");
    }
    if (cleanId.startsWith("CLB-")) {
      throw new Error("\u0639\u0645\u0644\u064A\u0627\u062A \u062A\u0623\u0643\u064A\u062F \u0627\u0644\u062D\u062C\u0632 \u062A\u062A\u0637\u0644\u0628 \u0627\u0644\u0645\u0639\u0631\u0641 \u0627\u0644\u0623\u0633\u0627\u0633\u064A bookingId \u0641\u0642\u0637 \u0648\u0644\u0627 \u062A\u0642\u0628\u0644 bookingCode.");
    }
    const booking = await this.getBookingByPrimaryId(cleanId);
    if (!booking) {
      throw new Error("\u0627\u0644\u062D\u062C\u0632 \u063A\u064A\u0631 \u0645\u0648\u062C\u0648\u062F");
    }
    if (booking.totalMealsCount < 50) {
      throw new Error(`\u0644\u0627 \u064A\u0645\u0643\u0646 \u062A\u0623\u0643\u064A\u062F \u062D\u062C\u0632 \u064A\u0642\u0644 \u0625\u062C\u0645\u0627\u0644\u064A \u0648\u062C\u0628\u0627\u062A\u0647 \u0639\u0646 50 \u0648\u062C\u0628\u0629 (\u0627\u0644\u0639\u062F\u062F \u0627\u0644\u062D\u0627\u0644\u064A: ${booking.totalMealsCount} \u0648\u062C\u0628\u0629). \u064A\u0631\u062C\u0649 \u062A\u0639\u062F\u064A\u0644 \u0627\u0644\u0643\u0645\u064A\u0627\u062A \u0623\u0648\u0644\u0627\u064B \u0644\u062A\u0635\u0644 \u0625\u0644\u0649 50 \u0648\u062C\u0628\u0629 \u0639\u0644\u0649 \u0627\u0644\u0623\u0642\u0644.`);
    }
    const prevStatus = booking.status;
    const newVersion = booking.version + 1;
    const now = (/* @__PURE__ */ new Date()).toISOString();
    const updatedBooking = {
      ...booking,
      status: "CONFIRMED",
      statusNotes: `\u062A\u0645 \u062A\u0623\u0643\u064A\u062F \u0648\u0627\u0639\u062A\u0645\u0627\u062F \u0627\u0644\u062D\u062C\u0632 \u0631\u0633\u0645\u064A\u0627\u064B \u0628\u0648\u0627\u0633\u0637\u0629 \u0627\u0644\u0625\u062F\u0627\u0631\u0629 (${performedBy}) \u0641\u064A ${(/* @__PURE__ */ new Date()).toLocaleString("ar-EG")}.`,
      version: newVersion,
      updatedAt: now
    };
    memoryDB = loadLocalDB();
    const memIdx = memoryDB.bookings.findIndex((b) => b.id === booking.id);
    if (memIdx !== -1) {
      memoryDB.bookings[memIdx] = updatedBooking;
      saveLocalDB(memoryDB);
    }
    if (databaseUrl) {
      try {
        const client = getPrismaClient();
        if (client) {
          await client.booking.update({
            where: { id: booking.id },
            data: {
              status: "CONFIRMED",
              statusNotes: updatedBooking.statusNotes,
              version: newVersion,
              updatedAt: /* @__PURE__ */ new Date()
            },
            select: { id: true }
          });
        }
      } catch (err) {
        logServerError(err, "db.confirmBooking.prisma");
      }
    }
    await this.addAuditLog({
      bookingId: booking.id,
      bookingCode: booking.bookingCode,
      action: "\u062A\u0623\u0643\u064A\u062F \u0648\u0627\u0639\u062A\u0645\u0627\u062F \u0627\u0644\u062D\u062C\u0632",
      performedBy,
      details: `\u062A\u0645 \u062A\u0623\u0643\u064A\u062F \u0648\u0627\u0639\u062A\u0645\u0627\u062F \u0627\u0644\u062D\u062C\u0632 ${booking.bookingCode} (\u062A\u063A\u064A\u064A\u0631 \u0627\u0644\u062D\u0627\u0644\u0629 \u0645\u0646 ${prevStatus} \u0625\u0644\u0649 CONFIRMED) \u0628\u0648\u0627\u0633\u0637\u0629 (${performedBy}). \u0625\u062C\u0645\u0627\u0644\u064A \u0627\u0644\u0648\u062C\u0628\u0627\u062A: ${booking.totalMealsCount} \u0648\u062C\u0628\u0629\u060C \u0627\u0644\u0642\u064A\u0645\u0629: ${booking.totalDistributorPrice} \u062C.\u0645.`
    });
    return updatedBooking;
  },
  async confirmFactoryOrderSent(orderId, performedBy = "\u0627\u0644\u0625\u062F\u0627\u0631\u0629") {
    memoryDB = loadLocalDB();
    const order = memoryDB.factoryOrders.find((fo) => fo.id === orderId || fo.orderNumber === orderId);
    if (!order) {
      throw new Error("\u0623\u0645\u0631 \u0627\u0644\u0645\u0635\u0646\u0639 \u063A\u064A\u0631 \u0645\u0648\u062C\u0648\u062F");
    }
    const now = (/* @__PURE__ */ new Date()).toISOString();
    order.status = "MANUALLY_CONFIRMED";
    order.sentBy = performedBy;
    order.sentAt = now;
    order.updatedAt = now;
    if (databaseUrl) {
      try {
        const client = getPrismaClient();
        if (client) {
          await client.factoryOrder.updateMany({
            where: { OR: [{ id: order.id }, { orderNumber: order.orderNumber }] },
            data: { status: "MANUALLY_CONFIRMED", updatedAt: /* @__PURE__ */ new Date() }
          });
        }
      } catch (err) {
        logServerError(err, "db.confirmFactoryOrderSent.prisma");
      }
    }
    await this.addAuditLog({
      bookingId: order.bookingId,
      bookingCode: order.bookingCode || "FACTORY_ORDER",
      action: "\u062A\u0623\u0643\u064A\u062F \u0625\u0631\u0633\u0627\u0644 \u0623\u0645\u0631 \u0627\u0644\u062A\u0634\u063A\u064A\u0644 \u0644\u0644\u0645\u0635\u0646\u0639 \u064A\u062F\u0648\u064A\u0627\u064B",
      performedBy,
      details: `\u0642\u0627\u0645 \u0627\u0644\u0625\u062F\u0627\u0631\u064A (${performedBy}) \u0628\u062A\u0623\u0643\u064A\u062F \u0625\u0631\u0633\u0627\u0644 \u0623\u0645\u0631 \u0627\u0644\u062A\u0634\u063A\u064A\u0644 ${order.orderNumber} (\u0627\u0644\u0625\u0635\u062F\u0627\u0631 v${order.version}) \u0625\u0644\u0649 \u0648\u0627\u062A\u0633\u0627\u0628 \u0627\u0644\u0645\u0635\u0646\u0639 \u064A\u062F\u0648\u064A\u0627\u064B \u0641\u064A ${now}.`
    });
    saveLocalDB(memoryDB);
    return order;
  }
};
function buildFactoryWhatsAppMessage(factoryOrder, booking, factoryPhone) {
  const itemsText = factoryOrder.items.map((it, idx) => {
    let drinkText = "\u0639\u0635\u064A\u0631 \u062C\u0647\u064A\u0646\u0629 \u0627\u0644\u0642\u064A\u0627\u0633\u064A";
    if (it.orientalSweetOption === "replace_juice") {
      drinkText = "\u0627\u0644\u0639\u0635\u064A\u0631 \u0645\u0633\u062A\u0628\u062F\u0644 \u0628\u0642\u0637\u0639\u0629 \u0634\u0631\u0642\u064A";
    } else if (it.drinkOption === "pepsi") {
      drinkText = "\u0627\u0633\u062A\u0628\u062F\u0627\u0644 \u0627\u0644\u0639\u0635\u064A\u0631 \u0628\u0643\u0627\u0646\u0632";
    } else if (it.drinkOption === "no_juice") {
      drinkText = "\u0628\u062F\u0648\u0646 \u0639\u0635\u064A\u0631";
    } else if (it.drinkLabel) {
      drinkText = it.drinkLabel;
    }
    let sweetText = "";
    if (it.orientalSweetOption === "add_with_juice") {
      sweetText = "\u0625\u0636\u0627\u0641\u0629 \u0642\u0637\u0639\u0629 \u0634\u0631\u0642\u064A \u0645\u0639 \u0627\u0644\u0627\u062D\u062A\u0641\u0627\u0638 \u0628\u0627\u0644\u0639\u0635\u064A\u0631 (+10 \u062C \u0644\u0644\u0645\u0635\u0646\u0639)";
    } else if (it.orientalSweetOption === "replace_juice") {
      sweetText = "\u0627\u0633\u062A\u0628\u062F\u0627\u0644 \u0627\u0644\u0639\u0635\u064A\u0631 \u0628\u0642\u0637\u0639\u0629 \u0634\u0631\u0642\u064A (+5 \u062C \u0644\u0644\u0645\u0635\u0646\u0639)";
    } else if (it.orientalSweetLabel && it.orientalSweetLabel !== "\u0628\u062F\u0648\u0646 \u0642\u0637\u0639\u0629 \u0634\u0631\u0642\u064A") {
      sweetText = it.orientalSweetLabel;
    }
    const itemHeader = factoryOrder.items.length > 1 ? `*\u0637\u0644\u0628 (${idx + 1}):* ` : "";
    const mealDisplay = !it.mealName || it.mealName === it.mealCode ? it.mealCode : `${it.mealName} (${it.mealCode})`;
    const unitFactPrice = it.unitFactoryPrice ?? (it.quantity ? Math.round((it.totalFactoryPrice || 0) / it.quantity) : 0);
    const totalFactPrice = it.totalFactoryPrice ?? unitFactPrice * (it.quantity || 0);
    const row = [
      `\u2022 ${itemHeader}*\u0627\u0644\u0648\u062C\u0628\u0629:* ${mealDisplay}`,
      `  - *\u0633\u0639\u0631 \u0627\u0644\u0645\u0635\u0646\u0639 \u0627\u0644\u0645\u0639\u062F\u0651\u0644 \u0644\u0644\u0628\u0648\u0643\u0633:* ${unitFactPrice} \u062C.\u0645`,
      `  - *\u0627\u0644\u0643\u0645\u064A\u0629:* ${it.quantity} \u0628\u0648\u0643\u0633`,
      `  - *\u0625\u062C\u0645\u0627\u0644\u064A \u0627\u0644\u0635\u0646\u0641 \u0644\u0644\u0645\u0635\u0646\u0639:* ${totalFactPrice} \u062C.\u0645`,
      `  - *\u062E\u064A\u0627\u0631 \u0627\u0644\u0645\u0634\u0631\u0648\u0628:* ${drinkText}`
    ];
    if (sweetText) {
      row.push(`  - *\u0625\u0636\u0627\u0641\u0629 \u0642\u0637\u0639\u0629 \u0634\u0631\u0642\u064A:* ${sweetText}`);
    }
    row.push(`  - *\u0627\u0644\u0645\u0643\u0648\u0646\u0627\u062A:* ${it.ingredients}`);
    return row.join("\n");
  }).join("\n\n");
  const totalCost = factoryOrder.factoryCostTotal || 0;
  const totalBoxes = factoryOrder.items.reduce((sum, it) => sum + (it.quantity || 0), 0) || booking.totalMealsCount;
  const validPayments = (factoryOrder.payments || []).filter((p) => p.status === "VALID");
  const paidToFactory = factoryOrder.paidToFactoryAmount !== void 0 ? factoryOrder.paidToFactoryAmount : validPayments.reduce((sum, p) => sum + (p.amount || 0), 0);
  const remainingToFactory = totalCost - paidToFactory;
  const paymentSummaryLines = [];
  if (paidToFactory > 0 || validPayments.length > 0) {
    paymentSummaryLines.push(
      `*\u0627\u0644\u0645\u062F\u0641\u0648\u0639 \u0644\u0644\u0645\u0635\u0646\u0639 (\u0627\u0644\u0639\u0631\u0628\u0648\u0646 / \u0627\u0644\u062F\u0641\u0639\u0627\u062A):* ${paidToFactory.toLocaleString("ar-EG")} \u062C\u0646\u064A\u0647 \u0645\u0635\u0631\u064A`
    );
    if (remainingToFactory < 0) {
      paymentSummaryLines.push(
        `*\u0631\u0635\u064A\u062F \u062F\u0627\u0626\u0646 (\u0633\u062F\u0627\u062F \u0628\u0627\u0644\u0632\u064A\u0627\u062F\u0629 \u0644\u0644\u0645\u0635\u0646\u0639):* +${Math.abs(remainingToFactory).toLocaleString("ar-EG")} \u062C\u0646\u064A\u0647 \u0645\u0635\u0631\u064A`
      );
    } else {
      paymentSummaryLines.push(
        `*\u0627\u0644\u0645\u062A\u0628\u0642\u064A \u0644\u0644\u0645\u0635\u0646\u0639:* ${remainingToFactory.toLocaleString("ar-EG")} \u062C\u0646\u064A\u0647 \u0645\u0635\u0631\u064A`
      );
    }
    if (validPayments.length > 0) {
      paymentSummaryLines.push(`*\u062A\u0641\u0627\u0635\u064A\u0644 \u062F\u0641\u0639\u0627\u062A \u0627\u0644\u0645\u0635\u0646\u0639 (${validPayments.length}):*`);
      validPayments.forEach((p, idx) => {
        const typeLabel = formatFactoryPaymentTypeLabel(p.paymentType);
        const methodLabel = formatFactoryPaymentMethodLabel(p.method);
        const recPart = p.receiptNumber ? ` | \u0645\u0631\u062C\u0639: ${p.receiptNumber}` : "";
        const notePart = p.notes ? ` (${p.notes})` : "";
        paymentSummaryLines.push(
          `  ${idx + 1}. ${typeLabel}: ${p.amount.toLocaleString("ar-EG")} \u062C.\u0645 - ${methodLabel} - \u0628\u062A\u0627\u0631\u064A\u062E ${p.date}${recPart}${notePart}`
        );
      });
    }
  }
  const lines = [
    `*\u0623\u0645\u0631 \u062A\u0634\u063A\u064A\u0644 \u0645\u0637\u0628\u062E \u0648\u0645\u0635\u0646\u0639 C\xC9L\xC8BRE CATERING*`,
    `-----------------------------------------`,
    `*\u0631\u0642\u0645 \u0623\u0645\u0631 \u0627\u0644\u062A\u0634\u063A\u064A\u0644:* ${factoryOrder.orderNumber} (\u0627\u0644\u0625\u0635\u062F\u0627\u0631 v${factoryOrder.version})`,
    `*\u0631\u0642\u0645 \u0627\u0644\u062D\u062C\u0632 \u0627\u0644\u0645\u0631\u062C\u0639\u064A:* ${booking.bookingCode}`,
    `*\u0628\u064A\u0627\u0646\u0627\u062A \u0627\u0644\u0639\u0645\u064A\u0644:* ${booking.customerName} | \u0647\u0627\u062A\u0641: ${booking.customerPhone}`,
    ...booking.customerWhatsapp && booking.customerWhatsapp !== booking.customerPhone ? [`*\u0648\u0627\u062A\u0633\u0627\u0628 \u0627\u0644\u0639\u0645\u064A\u0644:* ${booking.customerWhatsapp}`] : [],
    ...booking.eventName ? [`*\u0627\u0644\u0645\u0646\u0627\u0633\u0628\u0629:* ${booking.eventName}`] : [],
    `*\u0627\u0644\u062A\u0627\u0631\u064A\u062E:* ${factoryOrder.eventDate}`,
    `*\u0627\u0644\u0648\u0642\u062A:* ${factoryOrder.deliveryTime}`,
    `*\u0645\u0643\u0627\u0646 \u0627\u0644\u062A\u0633\u0644\u064A\u0645:* ${factoryOrder.deliveryLocation}`,
    `-----------------------------------------`,
    `*\u062A\u0641\u0627\u0635\u064A\u0644 \u0627\u0644\u0637\u0644\u0628 (${factoryOrder.items.length} ${factoryOrder.items.length > 1 ? "\u0623\u0635\u0646\u0627\u0641" : "\u0635\u0646\u0641"}):*`,
    itemsText,
    ...booking.notes && booking.notes.trim() ? [`
*\u0645\u0644\u0627\u062D\u0638\u0627\u062A \u0627\u0644\u0639\u0645\u064A\u0644 \u0639\u0644\u0649 \u0627\u0644\u0637\u0644\u0628:* ${booking.notes.trim()}`] : [],
    `-----------------------------------------`,
    `*\u0625\u062C\u0645\u0627\u0644\u064A \u0639\u062F\u062F \u0627\u0644\u0628\u0648\u0643\u0633\u0627\u062A:* ${totalBoxes} \u0628\u0648\u0643\u0633`,
    `*\u0625\u062C\u0645\u0627\u0644\u064A \u062A\u0643\u0644\u0641\u0629 \u0623\u0645\u0631 \u0627\u0644\u0645\u0635\u0646\u0639:* ${totalCost.toLocaleString("ar-EG")} \u062C\u0646\u064A\u0647 \u0645\u0635\u0631\u064A`,
    ...paymentSummaryLines
  ];
  const messageText = lines.join("\n");
  const cleanPhone = (factoryPhone || "").replace(/\D/g, "");
  const whatsappUrl = cleanPhone ? `https://wa.me/${cleanPhone}?text=${encodeURIComponent(messageText)}` : "";
  return { messageText, whatsappUrl };
}

// src/server/metaService.ts
var META_CONFIG = {
  verifyToken: process.env.META_VERIFY_TOKEN || "celebre_meta_verify_token_2026",
  pageAccessToken: process.env.META_PAGE_ACCESS_TOKEN || "",
  appSecret: process.env.META_APP_SECRET || "",
  phoneNumberId: process.env.META_PHONE_NUMBER_ID || "",
  apiVersion: "v21.0",
  officialPageUrl: "https://m.me/celebre.catering",
  officialWhatsAppNumber: CELEBRE_CONFIG.whatsappNumber
};
function isMetaAutomatedConfigured() {
  return Boolean(
    META_CONFIG.pageAccessToken && META_CONFIG.pageAccessToken.length > 25 && !META_CONFIG.pageAccessToken.includes("YOUR_") && !META_CONFIG.pageAccessToken.includes("MY_")
  );
}
function handleMetaWebhookVerification(req, res) {
  const mode = req.query["hub.mode"];
  const token = req.query["hub.verify_token"];
  const challenge = req.query["hub.challenge"];
  console.log(`[Meta Webhook] Verification request received. Mode: ${mode}, Token: ${token ? "***" : "missing"}`);
  if (mode && token) {
    if (mode === "subscribe" && token === META_CONFIG.verifyToken) {
      console.log("[Meta Webhook] Verification successful. Responding with challenge.");
      res.status(200).send(challenge);
      return;
    } else {
      console.warn("[Meta Webhook] Verification failed: Token mismatch or invalid mode.");
      res.status(403).json({ error: "Verification token mismatch" });
      return;
    }
  }
  res.status(400).json({ error: "Missing hub.mode or hub.verify_token query parameters" });
}
function handleMetaWebhookEvent(req, res) {
  try {
    const body = req.body;
    console.log("[Meta Webhook] Event payload received:", JSON.stringify(body, null, 2));
    if (body.object === "page") {
      body.entry?.forEach((entry) => {
        const webhookEvent = entry.messaging?.[0];
        if (webhookEvent) {
          const senderPsid = webhookEvent.sender?.id;
          console.log(`[Meta Messenger] Received event from sender PSID: ${senderPsid}`);
          if (webhookEvent.message) {
            console.log(`[Meta Messenger] Message text: ${webhookEvent.message.text}`);
          }
        }
      });
      res.status(200).send("EVENT_RECEIVED");
      return;
    }
    if (body.object === "whatsapp_business_account") {
      body.entry?.forEach((entry) => {
        entry.changes?.forEach((change) => {
          if (change.field === "messages") {
            const message = change.value?.messages?.[0];
            if (message) {
              console.log(`[Meta WhatsApp] Received message from: ${message.from}, type: ${message.type}`);
            }
          }
        });
      });
      res.status(200).send("EVENT_RECEIVED");
      return;
    }
    res.status(200).send("EVENT_RECEIVED");
  } catch (err) {
    console.error("[Meta Webhook] Error handling webhook event:", err);
    res.status(200).send("EVENT_RECEIVED");
  }
}
function getMetaDiagnosticStatus() {
  const isConfigured = isMetaAutomatedConfigured();
  return {
    automatedTransmissionActive: isConfigured,
    environmentMode: isConfigured ? "PRODUCTION_AUTOMATED" : "STANDALONE_FALLBACK_ACTIVE",
    webhookVerificationUrl: "/api/webhooks/meta",
    verifyTokenConfigured: Boolean(META_CONFIG.verifyToken),
    pageAccessTokenConfigured: isConfigured,
    directChannels: {
      whatsappNumber: CELEBRE_CONFIG.whatsappNumber,
      whatsappDirectUrl: `https://wa.me/${CELEBRE_CONFIG.whatsappNumber}`,
      messengerPageUrl: "https://m.me/celebre.catering",
      facebookPage: CELEBRE_CONFIG.socials.facebook,
      hotline: CELEBRE_CONFIG.hotline
    },
    transparencyNotice: isConfigured ? "\u062A\u0645 \u062A\u0647\u064A\u0626\u0629 \u0628\u064A\u0627\u0646\u0627\u062A \u0627\u0639\u062A\u0645\u0627\u062F Meta Graph API \u0628\u0646\u062C\u0627\u062D \u0644\u0644\u0625\u0631\u0633\u0627\u0644 \u0627\u0644\u0622\u0644\u064A." : "\u0627\u0644\u0625\u0631\u0633\u0627\u0644 \u0627\u0644\u0622\u0644\u064A \u0627\u0644\u0645\u0628\u0627\u0634\u0631 \u064A\u062A\u0637\u0644\u0628 \u0625\u062F\u062E\u0627\u0644 META_PAGE_ACCESS_TOKEN \u0631\u0633\u0645\u064A \u0645\u0646 Meta Developer Portal. \u0627\u0644\u062A\u0637\u0628\u064A\u0642 \u064A\u0639\u0645\u0644 \u0628\u0643\u0641\u0627\u0621\u0629 100% \u0639\u0628\u0631 \u0631\u0648\u0627\u0628\u0637 \u0627\u0644\u062D\u062C\u0632 \u0627\u0644\u0645\u0628\u0627\u0634\u0631\u0629 (WhatsApp wa.me \u0648 Messenger m.me)\u060C \u0648\u062C\u0645\u064A\u0639 \u0627\u0644\u062D\u062C\u0648\u0632\u0627\u062A \u062A\u064F\u062D\u0641\u0638 \u0641\u064A \u0642\u0627\u0639\u062F\u0629 \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A \u0628\u0635\u0648\u0631\u0629 \u0641\u0648\u0631\u064A\u0629 \u0648\u0645\u0633\u062A\u0642\u0644\u0629 \u062A\u0645\u0627\u0645\u0627\u064B."
  };
}
function buildBookingWhatsAppMessage(booking) {
  const itemsSummary = booking.items.map((it) => {
    let drinkLabel = it.drinkOption === "no_juice" ? "\u0628\u062F\u0648\u0646 \u0639\u0635\u064A\u0631 (-5\u062C)" : it.drinkOption === "pepsi" ? "\u0643\u0627\u0646\u0632 (+12\u062C)" : "\u0639\u0635\u064A\u0631 \u062C\u0647\u064A\u0646\u0629";
    if (it.orientalSweetOption === "replace_juice") {
      drinkLabel = "\u0627\u0644\u0639\u0635\u064A\u0631 \u0645\u0633\u062A\u0628\u062F\u0644 \u0628\u0642\u0637\u0639\u0629 \u0634\u0631\u0642\u064A (+15\u062C)";
    } else if (it.orientalSweetOption === "add_with_juice") {
      drinkLabel += " + \u0642\u0637\u0639\u0629 \u0634\u0631\u0642\u064A (+20\u062C)";
    }
    const unitPrice = it.unitDistributorPrice || Math.round(it.totalDistributorPrice / (it.quantity || 1));
    return `\u2022 \u0643\u0648\u062F: ${it.mealCode} | \u0633\u0639\u0631 \u0627\u0644\u0648\u062C\u0628\u0629: ${unitPrice} \u062C | \u0627\u0644\u0639\u062F\u062F: ${it.quantity} \u0648\u062C\u0628\u0629 | ${drinkLabel} | \u0627\u0644\u0625\u062C\u0645\u0627\u0644\u064A: ${it.totalDistributorPrice} \u062C`;
  }).join("\n");
  const rawText = `*\u0637\u0644\u0628 \u062D\u062C\u0632 \u062C\u062F\u064A\u062F - C\xC9L\xC8BRE CATERING*
\u26A0\uFE0F *\u062A\u0646\u0628\u064A\u0647 \u0647\u0627\u0645: \u0644\u0627 \u0625\u0631\u062C\u0627\u0639 \u0644\u0644\u0637\u0644\u0628\u0627\u062A \u0628\u0639\u062F \u0627\u0644\u0625\u0633\u062A\u0644\u0627\u0645*
-----------------------------------------
*\u0631\u0642\u0645 \u0627\u0644\u062D\u062C\u0632 \u0627\u0644\u0645\u0639\u062A\u0645\u062F:* ${booking.bookingCode}
*\u0631\u0645\u0632 \u0627\u0644\u062A\u062D\u0642\u0642 \u0627\u0644\u0633\u0631\u064A:* ${booking.securityCode}
*\u0627\u0633\u0645 \u0627\u0644\u0639\u0645\u064A\u0644:* ${booking.customerName}
*\u0631\u0642\u0645 \u0627\u0644\u0645\u0648\u0628\u0627\u064A\u0644:* ${booking.customerPhone}
*\u0627\u0644\u0645\u0646\u0627\u0633\u0628\u0629:* ${booking.eventName}
*\u062A\u0627\u0631\u064A\u062E \u0648\u0645\u0648\u0639\u062F \u0627\u0644\u062A\u0633\u0644\u064A\u0645:* ${booking.eventDate} \u0627\u0644\u0633\u0627\u0639\u0629 ${booking.deliveryTime}
*\u0645\u0643\u0627\u0646 \u0627\u0644\u062A\u0633\u0644\u064A\u0645:* ${booking.deliveryGovernorate} - ${booking.deliveryAddress}
-----------------------------------------
*\u062A\u0641\u0627\u0635\u064A\u0644 \u0627\u0644\u0648\u062C\u0628\u0627\u062A \u0627\u0644\u0645\u0637\u0644\u0648\u0628\u0629:*
${itemsSummary}
-----------------------------------------
*\u0625\u062C\u0645\u0627\u0644\u064A \u0639\u062F\u062F \u0627\u0644\u0628\u0648\u0643\u0633\u0627\u062A:* ${booking.totalMealsCount} \u0628\u0648\u0643\u0633
*\u0625\u062C\u0645\u0627\u0644\u064A \u0627\u0644\u0642\u064A\u0645\u0629 \u0627\u0644\u062A\u0642\u062F\u064A\u0631\u064A\u0629:* ${booking.totalDistributorPrice} \u062C\u0646\u064A\u0647 \u0645\u0635\u0631\u064A
*\u0645\u0644\u0627\u062D\u0638\u0627\u062A \u0627\u0644\u0639\u0645\u064A\u0644:* ${booking.notes || "\u0644\u0627 \u064A\u0648\u062C\u062F"}
-----------------------------------------
*\u0645\u062A\u0627\u0628\u0639\u0629 \u062D\u0627\u0644\u0629 \u0627\u0644\u062D\u062C\u0632:* https://celebre-eg.com/track?code=${booking.bookingCode}&verify=${booking.securityCode}
*\u0627\u0644\u062E\u0637 \u0627\u0644\u0633\u0627\u062E\u0646:* 01284484868
\xAB\u0643\u0644 \u0645\u0646\u0627\u0633\u0628\u0629.. \u0623\u062D\u0644\u0649 \u0645\u0639 \u0633\u064A\u0644\u064A\u0628\u0631\u064A\xBB`;
  const encoded = encodeURIComponent(rawText);
  const directUrl = `https://wa.me/${CELEBRE_CONFIG.whatsappNumber}?text=${encoded}`;
  return {
    messageText: rawText,
    directUrl
  };
}
async function notifyBookingViaMeta(booking) {
  if (!isMetaAutomatedConfigured()) {
    console.log(`[Meta Service] Skipping automated API dispatch for ${booking.bookingCode}: Real credentials not set.`);
    return {
      attempted: false,
      delivered: false,
      channel: "DIRECT_LINK_FALLBACK",
      note: "\u062D\u0641\u0638 \u0627\u0644\u062D\u062C\u0632 \u0645\u0624\u0643\u062F \u0641\u064A \u0642\u0627\u0639\u062F\u0629 \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A. \u0631\u0648\u0627\u0628\u0637 \u0627\u0644\u0625\u0631\u0633\u0627\u0644 \u0627\u0644\u0645\u0628\u0627\u0634\u0631\u0629 \u062C\u0627\u0647\u0632\u0629 \u0644\u0644\u0639\u0645\u064A\u0644 \u0648\u0627\u0644\u0625\u062F\u0627\u0631\u0629."
    };
  }
  try {
    console.log(`[Meta Service] Attempting Meta Graph API dispatch for booking ${booking.bookingCode}...`);
    const response = await fetch(`https://graph.facebook.com/${META_CONFIG.apiVersion}/me/messages`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${META_CONFIG.pageAccessToken}`
      },
      body: JSON.stringify({
        messaging_type: "MESSAGE_TAG",
        tag: "CONFIRMED_EVENT_UPDATE",
        recipient: {
          phone_number: booking.customerWhatsapp || booking.customerPhone
        },
        message: {
          text: `\u26A0\uFE0F \u062A\u0646\u0628\u064A\u0647 \u0647\u0627\u0645: \u0644\u0627 \u0625\u0631\u062C\u0627\u0639 \u0644\u0644\u0637\u0644\u0628\u0627\u062A \u0628\u0639\u062F \u0627\u0644\u0625\u0633\u062A\u0644\u0627\u0645.
\u062A\u0645 \u0627\u0633\u062A\u0644\u0627\u0645 \u062D\u062C\u0632\u0643 \u0644\u062F\u0649 \u0633\u064A\u0644\u064A\u0628\u0631\u064A \u0643\u0627\u062A\u0631\u064A\u0646\u062C \u0628\u0631\u0642\u0645: ${booking.bookingCode}. \u0631\u0645\u0632 \u0627\u0644\u062A\u062D\u0642\u0642 \u0644\u0644\u0645\u062A\u0627\u0628\u0639\u0629: ${booking.securityCode}. \u0627\u0644\u0625\u062C\u0645\u0627\u0644\u064A: ${booking.totalDistributorPrice} \u062C. \u0644\u0644\u062A\u0648\u0627\u0635\u0644: 01284484868.`
        }
      })
    });
    if (!response.ok) {
      const errText = await response.text();
      console.warn(`[Meta Service] Meta Graph API returned non-OK status ${response.status}:`, errText);
      return {
        attempted: true,
        delivered: false,
        channel: "DIRECT_LINK_FALLBACK",
        note: `\u062A\u0639\u0630\u0631 \u0627\u0644\u0625\u0631\u0633\u0627\u0644 \u0627\u0644\u062A\u0644\u0642\u0627\u0626\u064A \u0639\u0628\u0631 Meta API (${response.status})\u060C \u0648\u062A\u0645 \u062A\u0648\u0641\u064A\u0631 \u0631\u0648\u0627\u0628\u0637 \u0627\u0644\u0625\u0631\u0633\u0627\u0644 \u0627\u0644\u0641\u0648\u0631\u064A\u0629. \u0627\u0644\u062D\u062C\u0632 \u0645\u062D\u0641\u0648\u0638 \u0628\u0623\u0645\u0627\u0646.`
      };
    }
    const data = await response.json();
    console.log(`[Meta Service] Meta Graph API success:`, data);
    return {
      attempted: true,
      delivered: true,
      channel: "META_GRAPH_API",
      note: "\u062A\u0645 \u0625\u0631\u0633\u0627\u0644 \u0627\u0644\u0625\u0634\u0639\u0627\u0631 \u0627\u0644\u0622\u0644\u064A \u0628\u0646\u062C\u0627\u062D."
    };
  } catch (err) {
    console.warn(`[Meta Service] Network or API error during Meta dispatch (non-blocking):`, err?.message || err);
    return {
      attempted: true,
      delivered: false,
      channel: "DIRECT_LINK_FALLBACK",
      note: "\u0641\u0634\u0644 \u0627\u0644\u0627\u062A\u0635\u0627\u0644 \u0627\u0644\u062E\u0627\u0631\u062C\u064A \u0628\u0640 Meta\u060C \u0648\u0627\u0644\u062D\u062C\u0632 \u0645\u062D\u0641\u0648\u0638 \u0628\u0627\u0644\u0643\u0627\u0645\u0644 \u0641\u064A \u0642\u0627\u0639\u062F\u0629 \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A."
    };
  }
}
async function sendAdminRecoveryOtpViaMeta(username, otp) {
  if (!isMetaAutomatedConfigured()) {
    return false;
  }
  try {
    const response = await fetch(`https://graph.facebook.com/${META_CONFIG.apiVersion}/me/messages`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${META_CONFIG.pageAccessToken}`
      },
      body: JSON.stringify({
        messaging_type: "UPDATE",
        recipient: {
          phone_number: META_CONFIG.officialWhatsAppNumber
        },
        message: {
          text: `\u0631\u0645\u0632 \u0627\u0633\u062A\u0631\u062F\u0627\u062F \u0643\u0644\u0645\u0629 \u0645\u0631\u0648\u0631 \u0644\u0648\u062D\u0629 \u0627\u0644\u0625\u062F\u0627\u0631\u0629 \u0644\u062D\u0633\u0627\u0628 (${username}) \u0647\u0648: ${otp} (\u0635\u0627\u0644\u062D \u0644\u0645\u062F\u0629 10 \u062F\u0642\u0627\u0626\u0642 \u0648\u0644\u0644\u0645\u0631\u0629 \u0627\u0644\u0648\u0627\u062D\u062F\u0629 \u0641\u0642\u0637).`
        }
      })
    });
    return response.ok;
  } catch {
    return false;
  }
}

// src/server/messengerWebhook.ts
import crypto3 from "crypto";
import { Router } from "express";

// src/server/isolatedTestStore.ts
import crypto from "crypto";
import fs3 from "fs";
import os from "os";
import path3 from "path";
var ISOLATED_TEST_DB_PATH = path3.join(os.tmpdir(), "celebre-isolated-webhook-test-db.json");
var FORBIDDEN_REAL_CUSTOMER_PATTERNS = [
  /محمود/i,
  /mahmoud/i,
  /أحمد\s*عصام/i,
  /احمد\s*عصام/i,
  /عصام\s*الدين/i,
  /01158855911/,
  /20115885911/
];
var REAL_EGYPTIAN_PHONE_PATTERN = /(?:\+?20|0)1[0125]\d{8}/;
function containsForbiddenRealCustomerData(rawText) {
  if (!rawText) return false;
  for (const pattern of FORBIDDEN_REAL_CUSTOMER_PATTERNS) {
    if (pattern.test(rawText)) return true;
  }
  if (REAL_EGYPTIAN_PHONE_PATTERN.test(rawText.replace(/[\s-]/g, ""))) {
    return true;
  }
  return false;
}
function isAllowedSyntheticTestUser(userId) {
  return /^test_user_[a-zA-Z0-9_-]{1,32}$/.test((userId || "").trim());
}
function readIsolatedStore() {
  try {
    if (!fs3.existsSync(ISOLATED_TEST_DB_PATH)) {
      return { test_webhook_bookings: [] };
    }
    const raw = fs3.readFileSync(ISOLATED_TEST_DB_PATH, "utf8");
    const parsed = JSON.parse(raw);
    return {
      test_webhook_bookings: Array.isArray(parsed?.test_webhook_bookings) ? parsed.test_webhook_bookings : []
    };
  } catch {
    return { test_webhook_bookings: [] };
  }
}
function writeIsolatedStore(data) {
  fs3.writeFileSync(ISOLATED_TEST_DB_PATH, JSON.stringify(data, null, 2), "utf8");
}
function insertIsolatedTestBooking(input) {
  const cleanUserId = (input.testUserId || "").trim();
  if (!isAllowedSyntheticTestUser(cleanUserId)) {
    throw new Error("INVALID_TEST_USER_ID: Allowed only synthetic test_user_* identifiers");
  }
  if (containsForbiddenRealCustomerData(cleanUserId) || input.rawGuardPayload && containsForbiddenRealCustomerData(input.rawGuardPayload)) {
    throw new Error("REAL_CUSTOMER_DATA_FORBIDDEN: Real customer names or phone numbers are blocked in test mode");
  }
  if (!Array.isArray(input.items) || input.items.length === 0) {
    throw new Error("EMPTY_TEST_ITEMS: At least one meal item is required");
  }
  const calculatedItems = input.items.map((reqItem) => {
    const cleanCode = (reqItem.mealCode || "").trim();
    const meal = INITIAL_MEALS.find(
      (m) => m.code.toLowerCase() === cleanCode.toLowerCase() && m.isActive
    );
    if (!meal) {
      throw new Error(`UNKNOWN_MEAL_CODE: ${cleanCode}`);
    }
    const quantity = Math.floor(Number(reqItem.quantity) || 0);
    if (quantity <= 0 || quantity > 1e3) {
      throw new Error(`INVALID_TEST_QUANTITY: ${reqItem.quantity}`);
    }
    const unitPrice = meal.distributorPrice;
    const lineTotal = unitPrice * quantity;
    return {
      meal_code: meal.code,
      meal_name: meal.name,
      quantity,
      unit_price: unitPrice,
      line_total: lineTotal
    };
  });
  const totalMeals = calculatedItems.reduce((sum, it) => sum + it.quantity, 0);
  const totalAmountEgp = calculatedItems.reduce((sum, it) => sum + it.line_total, 0);
  const randomSuffix = crypto.randomBytes(3).toString("hex").toUpperCase();
  const bookingId = `TEST-BK-${Date.now()}-${randomSuffix}`;
  const record = {
    booking_id: bookingId,
    table: "test_webhook_bookings",
    environment: "ISOLATED_TEST_SANDBOX",
    test_user_id: cleanUserId,
    items: calculatedItems,
    total_meals: totalMeals,
    total_amount_egp: totalAmountEgp,
    currency: "EGP",
    source: "messenger_webhook_test",
    inserted_at: (/* @__PURE__ */ new Date()).toISOString()
  };
  const store = readIsolatedStore();
  store.test_webhook_bookings.unshift(record);
  writeIsolatedStore(store);
  return record;
}
function getIsolatedTestBookingById(bookingId) {
  const store = readIsolatedStore();
  return store.test_webhook_bookings.find((b) => b.booking_id === bookingId) || null;
}

// src/data/seoCatalog.ts
var SITE_URL = "https://www.celebre-eg.com";
var DEFAULT_OG_IMAGE = `${SITE_URL}${CELEBRE_CONFIG.boxImage}`;
var DEFAULT_LOGO_URL = `${SITE_URL}${CELEBRE_CONFIG.logoUrl}`;
var MEAL_SLUGS = {
  "Sale-01": "sale-01-gateau-roumi-creamy-baton-sale",
  "Sale-02": "sale-02-gateau-roumi-creamy-mini-pizza-baton-sale",
  "Sale-03": "sale-03-gateau-roumi-creamy-feta-pastrami",
  "Sale-04": "sale-04-gateau-butter-pate-cheese-olives",
  "Sale-05": "sale-05-gateau-french-cordon-bleu-pastrami",
  "Sale-06": "sale-06-gateau-roumi-cordon-bleu-petit-pain",
  "Sale-07": "sale-07-gateau-french-roumi-cheese",
  "Sale-08": "sale-08-gateau-french-smoked-turkey",
  "Sale-09": "sale-09-gateau-roumi-smoked-turkey-petit-pain",
  "Sale-10": "sale-10-gateau-french-grilled-kofta",
  "Sale-11": "sale-11-gateau-french-chicken-pane",
  "Sale-12": "sale-12-gateau-french-roumi-pastrami",
  "Sale-13": "sale-13-gateau-pane-baladi-roumi-petit-pain",
  "Sale-14": "sale-14-gateau-kofta-roumi-petit-pain",
  "Sale-15": "sale-15-petit-pain-kofta-turkey-luncheon-roumi",
  "Sale-16": "sale-16-gateau-french-roumi-smoked-turkey",
  "Sale-17": "sale-17-gateau-pane-baladi-kofta-petit-pain",
  "Sale-18": "sale-18-gateau-french-pane-roumi",
  "Sale-19": "sale-19-gateau-french-kofta-roumi",
  "Sale-20": "sale-20-gateau-french-kofta-pane"
};
var PUBLIC_MEAL_CATALOG = INITIAL_MEALS.map((m) => {
  const slug = MEAL_SLUGS[m.code] || m.code.toLowerCase();
  const urlPath = `/meals/${slug}/`;
  const img = m.image || CELEBRE_CONFIG.boxImage;
  return {
    code: m.code,
    slug,
    name: m.name,
    category: m.category,
    categoryLabel: "\u0639\u0631\u0648\u0636 \u0633\u064A\u0644\u064A\u0628\u0631\u064A",
    ingredients: m.ingredients,
    distributorPrice: m.distributorPrice,
    hasJuice: m.hasJuice,
    image: img,
    absoluteImage: `${SITE_URL}${img}`,
    urlPath,
    canonicalUrl: `${SITE_URL}${urlPath}`
  };
});
function getMealSlug(code) {
  return MEAL_SLUGS[code] || code.toLowerCase();
}
function getMealUrlPath(code) {
  return `/meals/${getMealSlug(code)}/`;
}
function getMealCanonicalUrl(code) {
  return `${SITE_URL}${getMealUrlPath(code)}`;
}

// src/server/messengerClient.ts
var testDispatcher = null;
var handoverTestDispatcher = null;
var DEFAULT_META_GRAPH_API_VERSION = "v27.0";
function getMessengerGraphApiVersion() {
  const configured = (process.env.META_GRAPH_API_VERSION || DEFAULT_META_GRAPH_API_VERSION).trim();
  return /^v\d+\.\d+$/.test(configured) ? configured : DEFAULT_META_GRAPH_API_VERSION;
}
var DEFAULT_META_PAGE_INBOX_APP_ID = "263902037430900";
function getPageAccessToken() {
  return (process.env.META_PAGE_ACCESS_TOKEN || "").trim();
}
function getHandoverTargetAppId() {
  return (process.env.META_HANDOVER_TARGET_APP_ID || DEFAULT_META_PAGE_INBOX_APP_ID).trim();
}
function isHandoverApiEnabled() {
  return (process.env.META_HANDOVER_ENABLED || "").trim().toLowerCase() !== "false";
}
function truncateSafe(value, maxLen) {
  const cleaned = value.trim();
  if (cleaned.length <= maxLen) return cleaned;
  return `${cleaned.slice(0, Math.max(0, maxLen - 3)).trim()}...`;
}
function normalizeButtons(buttons) {
  if (!Array.isArray(buttons) || buttons.length === 0) return void 0;
  return buttons.slice(0, 3).map((btn) => {
    const title = btn.title.trim().slice(0, 20);
    if (btn.type === "web_url") {
      return {
        type: "web_url",
        title,
        url: btn.url,
        ...btn.webview_height_ratio ? { webview_height_ratio: btn.webview_height_ratio } : {}
      };
    }
    return {
      type: "postback",
      title,
      payload: btn.payload.slice(0, 1e3)
    };
  });
}
function normalizeAttachment(attachment) {
  if (attachment.type === "image") {
    return {
      type: "image",
      payload: {
        url: attachment.payload.url,
        ...typeof attachment.payload.is_reusable === "boolean" ? { is_reusable: attachment.payload.is_reusable } : {}
      }
    };
  }
  if (attachment.payload.template_type === "button") {
    const normalizedBtns = normalizeButtons(attachment.payload.buttons) || [];
    return {
      type: "template",
      payload: {
        template_type: "button",
        text: attachment.payload.text.trim().slice(0, 640),
        buttons: normalizedBtns
      }
    };
  }
  return {
    type: "template",
    payload: {
      template_type: "generic",
      image_aspect_ratio: attachment.payload.image_aspect_ratio || "square",
      elements: attachment.payload.elements.slice(0, 10).map((el) => {
        const normalizedBtns = normalizeButtons(el.buttons);
        return {
          title: truncateSafe(el.title, 80),
          ...el.subtitle ? { subtitle: truncateSafe(el.subtitle, 80) } : {},
          ...el.image_url ? { image_url: el.image_url } : {},
          ...el.default_action ? { default_action: el.default_action } : {},
          ...normalizedBtns ? { buttons: normalizedBtns } : {}
        };
      })
    }
  };
}
function buildMessengerGraphMessagePayload(msg, options) {
  const quickReplies = Array.isArray(msg.quickReplies) && msg.quickReplies.length > 0 ? msg.quickReplies.slice(0, 13).map((qr) => ({
    content_type: "text",
    title: qr.title.trim().slice(0, 20),
    payload: qr.payload.slice(0, 1e3)
  })) : void 0;
  const messageBody = msg.attachment && !options?.forceTextOnly ? {
    attachment: normalizeAttachment(msg.attachment),
    ...quickReplies ? { quick_replies: quickReplies } : {}
  } : {
    text: msg.text.slice(0, 1950),
    ...quickReplies ? { quick_replies: quickReplies } : {}
  };
  return {
    messaging_type: "RESPONSE",
    recipient: { id: msg.psid },
    message: messageBody
  };
}
async function postGraphMessage(apiVersion, pageAccessToken, payload) {
  const response = await fetch(`https://graph.facebook.com/${apiVersion}/me/messages`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${pageAccessToken}`
    },
    body: JSON.stringify(payload)
  });
  if (!response.ok) {
    let errDetail = "";
    try {
      const errJson = await response.json();
      if (errJson?.error) {
        errDetail = ` (code=${errJson.error.code || "unknown"}: ${String(errJson.error.message || "").slice(0, 140)})`;
      }
    } catch {
    }
    return { ok: false, status: response.status, errDetail };
  }
  const data = await response.json();
  return { ok: true, status: response.status, messageId: data?.message_id };
}
async function sendMessengerMessage(msg) {
  if (testDispatcher) {
    return await testDispatcher(msg);
  }
  const pageAccessToken = getPageAccessToken();
  if (!pageAccessToken || pageAccessToken.includes("YOUR_") || pageAccessToken.includes("MY_")) {
    console.warn("[Messenger Client] Reply skipped: META_PAGE_ACCESS_TOKEN is missing or placeholder.");
    return { sent: false, skipped: true };
  }
  const apiVersion = getMessengerGraphApiVersion();
  const payload = buildMessengerGraphMessagePayload(msg);
  try {
    const primaryResult = await postGraphMessage(apiVersion, pageAccessToken, payload);
    if (primaryResult.ok) {
      return { sent: true, messageId: primaryResult.messageId };
    }
    console.warn(
      `[Messenger Client] Graph API (${apiVersion}) send failed with HTTP ${primaryResult.status}${primaryResult.errDetail || ""}`
    );
    if (msg.attachment && msg.text.trim()) {
      const fallbackPayload = buildMessengerGraphMessagePayload(msg, { forceTextOnly: true });
      const fallbackResult = await postGraphMessage(apiVersion, pageAccessToken, fallbackPayload);
      if (fallbackResult.ok) {
        return {
          sent: true,
          usedFallbackText: true,
          messageId: fallbackResult.messageId
        };
      }
    }
    return { sent: false, errorStatus: primaryResult.status };
  } catch (err) {
    console.warn("[Messenger Client] Network error dispatching Messenger reply:", err?.message || err);
    return { sent: false };
  }
}
async function callThreadControlEndpoint(endpoint, psid, bodyPayload, targetAppId, metadata) {
  if (!isHandoverApiEnabled()) {
    return { ok: false, skipped: true, reason: "HANDOVER_DISABLED" };
  }
  if (handoverTestDispatcher) {
    return await handoverTestDispatcher({
      action: endpoint,
      psid,
      targetAppId,
      metadata
    });
  }
  const pageAccessToken = getPageAccessToken();
  if (!pageAccessToken || pageAccessToken.includes("YOUR_") || pageAccessToken.includes("MY_")) {
    console.warn(`[Messenger Handover] ${endpoint} skipped: META_PAGE_ACCESS_TOKEN is missing or placeholder.`);
    return { ok: false, skipped: true, reason: "MISSING_PAGE_ACCESS_TOKEN" };
  }
  const apiVersion = getMessengerGraphApiVersion();
  try {
    const response = await fetch(`https://graph.facebook.com/${apiVersion}/me/${endpoint}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${pageAccessToken}`
      },
      body: JSON.stringify(bodyPayload)
    });
    if (!response.ok) {
      let errCode;
      let errMsg = "";
      try {
        const errJson = await response.json();
        errCode = errJson?.error?.code;
        errMsg = String(errJson?.error?.message || "").slice(0, 160);
      } catch {
      }
      const isPermissionErr = response.status === 401 || response.status === 403 || errCode === 10 || errCode === 190 || errCode === 200;
      const isNotSupportedOrNotOwner = errCode === 100 || response.status === 400;
      console.warn(
        `[Messenger Handover] ${endpoint} (${apiVersion}) failed HTTP ${response.status} (code=${errCode || "unknown"}: ${errMsg || "no_message"})`
      );
      return {
        ok: false,
        permissionDenied: isPermissionErr,
        notSupported: isNotSupportedOrNotOwner,
        errorStatus: response.status,
        errorCode: errCode,
        reason: errMsg || `HTTP_${response.status}`
      };
    }
    return { ok: true };
  } catch (err) {
    console.warn(`[Messenger Handover] Network error calling ${endpoint}:`, err?.message || err);
    return { ok: false, reason: String(err?.message || "NETWORK_ERROR") };
  }
}
async function takeThreadControl(psid, metadata) {
  const payload = {
    recipient: { id: psid },
    ...metadata ? { metadata: metadata.slice(0, 200) } : {}
  };
  return callThreadControlEndpoint("take_thread_control", psid, payload, void 0, metadata);
}
async function passThreadControl(psid, options) {
  const targetAppId = (options?.targetAppId || getHandoverTargetAppId()).trim();
  const payload = {
    recipient: { id: psid },
    target_app_id: targetAppId,
    ...options?.metadata ? { metadata: options.metadata.slice(0, 200) } : {}
  };
  return callThreadControlEndpoint("pass_thread_control", psid, payload, targetAppId, options?.metadata);
}

// src/server/messengerSessionStore.ts
import crypto2 from "crypto";
import fs4 from "fs";
import os2 from "os";
import path4 from "path";
var DEFAULT_MESSENGER_SESSION_TTL_MS = 24 * 60 * 60 * 1e3;
var DEFAULT_PSID_LOCK_TTL_MS = 15 * 1e3;
var DEFAULT_PSID_LOCK_WAIT_MS = 8 * 1e3;
var STALE_EVENT_CLAIM_MS = 60 * 1e3;
function getMessengerSessionTtlMs() {
  const raw = Number(process.env.MESSENGER_SESSION_TTL_MS);
  if (Number.isFinite(raw) && raw > 0) {
    return raw;
  }
  return DEFAULT_MESSENGER_SESSION_TTL_MS;
}
function isSessionExpired(session, nowMs = Date.now()) {
  if (!session || session.step === "IDLE" || session.step === "CONFIRMED") {
    return false;
  }
  const updatedMs = Date.parse(session.updatedAt || "");
  if (!Number.isFinite(updatedMs)) {
    return false;
  }
  return nowMs - updatedMs > getMessengerSessionTtlMs();
}
var testPrismaClientOverride = void 0;
function getActivePrismaClient() {
  if (testPrismaClientOverride !== void 0) {
    return testPrismaClientOverride;
  }
  if (!process.env.DATABASE_URL) {
    return null;
  }
  return getPrismaClient();
}
function getSessionStoreFilePath() {
  const baseDir = process.env.CELEBRE_TEST_DB_DIR ? path4.resolve(process.env.CELEBRE_TEST_DB_DIR) : os2.tmpdir();
  return path4.join(baseDir, "celebre-messenger-sessions.json");
}
var activeLocks = /* @__PURE__ */ new Set();
function readStore() {
  const filePath = getSessionStoreFilePath();
  try {
    if (!fs4.existsSync(filePath)) {
      return { sessions: {}, processedEvents: {} };
    }
    const raw = fs4.readFileSync(filePath, "utf8");
    const parsed = JSON.parse(raw);
    return {
      sessions: parsed?.sessions && typeof parsed.sessions === "object" ? parsed.sessions : {},
      processedEvents: parsed?.processedEvents && typeof parsed.processedEvents === "object" ? parsed.processedEvents : {}
    };
  } catch {
    return { sessions: {}, processedEvents: {} };
  }
}
function writeStore(store) {
  const filePath = getSessionStoreFilePath();
  const dir = path4.dirname(filePath);
  if (!fs4.existsSync(dir)) {
    fs4.mkdirSync(dir, { recursive: true });
  }
  const keys = Object.keys(store.processedEvents);
  if (keys.length > 2e3) {
    const sorted = keys.sort(
      (a, b) => (store.processedEvents[a]?.processedAt || "").localeCompare(
        store.processedEvents[b]?.processedAt || ""
      )
    );
    for (const oldKey of sorted.slice(0, keys.length - 2e3)) {
      delete store.processedEvents[oldKey];
    }
  }
  fs4.writeFileSync(filePath, JSON.stringify(store, null, 2), "utf8");
}
function resolveSessionThreadOwner(session) {
  if (session.threadOwner === "AGENT" || session.threadOwner === "BOOKING_FLOW") {
    return session.threadOwner;
  }
  return session.step === "IDLE" || session.step === "CONFIRMED" ? "AGENT" : "BOOKING_FLOW";
}
function createEmptySession(psid) {
  return {
    psid,
    draftId: `draft-${Date.now()}-${crypto2.randomBytes(3).toString("hex")}`,
    step: "IDLE",
    stateVersion: 1,
    threadOwner: "AGENT",
    items: [],
    updatedAt: (/* @__PURE__ */ new Date()).toISOString()
  };
}
var SESSION_BOOKING_CODE = "MESSENGER_SESSION";
var EVENT_BOOKING_CODE = "MESSENGER_EVENT";
var LOCK_BOOKING_CODE = "MESSENGER_LOCK";
function getSessionRowId(psid) {
  return `ms-sess:${psid}`;
}
function getLockRowId(psid) {
  return `ms-lock:${psid}`;
}
function buildCompositeEventKey(psid, eventKey) {
  const cleanKey = (eventKey || "").trim();
  const cleanPsid = (psid || "").trim();
  if (!cleanPsid) return cleanKey;
  return `${cleanPsid}::${cleanKey}`;
}
function getEventRowId(psid, eventKey) {
  const composite = buildCompositeEventKey(psid, eventKey);
  const digest = crypto2.createHash("sha256").update(composite, "utf8").digest("hex").slice(0, 48);
  return `ms-evt:${digest}`;
}
function isUniqueConstraintError(err) {
  if (!err) return false;
  if (err.code === "P2002") return true;
  const msg = String(err.message || "").toLowerCase();
  return msg.includes("unique constraint") || msg.includes("duplicate key");
}
function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
function isClaimCurrentlyBlocking(record, nowMs = Date.now()) {
  if (!record) return false;
  if (record.status !== "IN_PROGRESS") {
    return true;
  }
  const claimedMs = Date.parse(record.processedAt || "");
  if (!Number.isFinite(claimedMs)) {
    return true;
  }
  return nowMs - claimedMs < STALE_EVENT_CLAIM_MS;
}
var messengerSessionStore = {
  setPrismaClientForTests(client) {
    testPrismaClientOverride = client;
  },
  isDatabasePersistenceEnabled() {
    return Boolean(getActivePrismaClient());
  },
  getSession(psid) {
    const store = readStore();
    return store.sessions[psid] || createEmptySession(psid);
  },
  async getSessionAsync(psid) {
    const client = getActivePrismaClient();
    if (client) {
      try {
        const row = await client.auditLog.findUnique({
          where: { id: getSessionRowId(psid) }
        });
        if (row?.details) {
          const parsed = JSON.parse(row.details);
          if (parsed && parsed.psid === psid) {
            this.saveSession(parsed, { preserveUpdatedAt: true, preserveStateVersion: true });
            return parsed;
          }
        }
        const fresh = createEmptySession(psid);
        this.saveSession(fresh, { preserveUpdatedAt: true, preserveStateVersion: true });
        return fresh;
      } catch (err) {
        console.warn("[Messenger SessionStore] DB read fallback to local:", err?.message || err);
      }
    }
    return this.getSession(psid);
  },
  saveSession(session, options) {
    const store = readStore();
    const prevVersion = typeof session.stateVersion === "number" && session.stateVersion >= 1 ? session.stateVersion : 0;
    const nextVersion = options?.preserveStateVersion ? prevVersion || 1 : prevVersion + 1;
    const updated = {
      ...session,
      stateVersion: nextVersion,
      updatedAt: options?.preserveUpdatedAt && session.updatedAt ? session.updatedAt : (/* @__PURE__ */ new Date()).toISOString()
    };
    store.sessions[session.psid] = updated;
    writeStore(store);
    return updated;
  },
  async saveSessionAsync(session, options) {
    const updated = this.saveSession(session, options);
    const client = getActivePrismaClient();
    if (client) {
      try {
        const rowId = getSessionRowId(updated.psid);
        const serialized = JSON.stringify(updated);
        await client.auditLog.upsert({
          where: { id: rowId },
          create: {
            id: rowId,
            bookingId: null,
            bookingCode: SESSION_BOOKING_CODE,
            action: "MESSENGER_STATE",
            performedBy: updated.psid,
            details: serialized
          },
          update: {
            details: serialized,
            timestamp: /* @__PURE__ */ new Date()
          }
        });
      } catch (err) {
        console.warn("[Messenger SessionStore] DB save fallback to local:", err?.message || err);
      }
    }
    return updated;
  },
  resetSession(psid) {
    const fresh = createEmptySession(psid);
    return this.saveSession(fresh, { preserveStateVersion: true });
  },
  async resetSessionAsync(psid) {
    const fresh = createEmptySession(psid);
    return await this.saveSessionAsync(fresh, { preserveStateVersion: true });
  },
  getProcessedEvent(eventKey, psid = "") {
    if (!eventKey) return null;
    const store = readStore();
    const composite = buildCompositeEventKey(psid, eventKey);
    return store.processedEvents[composite] || store.processedEvents[eventKey] || null;
  },
  async getProcessedEventAsync(eventKey, psid = "") {
    if (!eventKey) return null;
    const client = getActivePrismaClient();
    if (client) {
      try {
        const row = await client.auditLog.findUnique({
          where: { id: getEventRowId(psid, eventKey) }
        });
        if (row?.details) {
          const parsed = JSON.parse(row.details);
          if (parsed?.eventKey === eventKey && isClaimCurrentlyBlocking(parsed)) {
            this.markEventProcessed(parsed);
            return parsed;
          }
        }
        return null;
      } catch (err) {
        console.warn("[Messenger SessionStore] Event DB lookup fallback:", err?.message || err);
      }
    }
    const local = this.getProcessedEvent(eventKey, psid);
    return isClaimCurrentlyBlocking(local) ? local : null;
  },
  markEventProcessed(record) {
    if (!record.eventKey) return;
    const normalized = {
      ...record,
      status: record.status || "PROCESSED"
    };
    const store = readStore();
    const composite = buildCompositeEventKey(normalized.psid, normalized.eventKey);
    store.processedEvents[composite] = normalized;
    writeStore(store);
  },
  async markEventProcessedAsync(record) {
    if (!record.eventKey) return;
    const normalized = {
      ...record,
      status: record.status || "PROCESSED"
    };
    this.markEventProcessed(normalized);
    const client = getActivePrismaClient();
    if (client) {
      try {
        const rowId = getEventRowId(normalized.psid, normalized.eventKey);
        const serialized = JSON.stringify(normalized);
        await client.auditLog.upsert({
          where: { id: rowId },
          create: {
            id: rowId,
            bookingId: normalized.bookingId || null,
            bookingCode: EVENT_BOOKING_CODE,
            action: normalized.status === "IN_PROGRESS" ? "MESSENGER_EVENT_CLAIM" : "MESSENGER_EVENT",
            performedBy: normalized.psid,
            details: serialized
          },
          update: {
            bookingId: normalized.bookingId || null,
            action: normalized.status === "IN_PROGRESS" ? "MESSENGER_EVENT_CLAIM" : "MESSENGER_EVENT",
            details: serialized,
            timestamp: /* @__PURE__ */ new Date()
          }
        });
      } catch (err) {
        console.warn("[Messenger SessionStore] Event DB save warning:", err?.message || err);
      }
    }
  },
  /**
   * Atomically claims `(psid, eventKey)` across Serverless instances using PostgreSQL PK uniqueness (`P2002`).
   * Guarantees that simultaneous duplicate webhooks for the same Message ID / event cannot both execute.
   */
  async tryAcquireEventClaimAsync(psid, eventKey) {
    if (!eventKey) {
      return { acquired: true, backend: getActivePrismaClient() ? "postgresql" : "local" };
    }
    const claimRecord = {
      eventKey,
      psid,
      status: "IN_PROGRESS",
      processedAt: (/* @__PURE__ */ new Date()).toISOString()
    };
    const client = getActivePrismaClient();
    if (client) {
      const rowId = getEventRowId(psid, eventKey);
      const serialized = JSON.stringify(claimRecord);
      try {
        await client.auditLog.create({
          data: {
            id: rowId,
            bookingId: null,
            bookingCode: EVENT_BOOKING_CODE,
            action: "MESSENGER_EVENT_CLAIM",
            performedBy: psid,
            details: serialized
          }
        });
        this.markEventProcessed(claimRecord);
        return { acquired: true, backend: "postgresql" };
      } catch (err) {
        if (isUniqueConstraintError(err)) {
          try {
            const existingRow = await client.auditLog.findUnique({ where: { id: rowId } });
            const existing = existingRow?.details ? JSON.parse(existingRow.details) : null;
            if (existing && !isClaimCurrentlyBlocking(existing)) {
              await client.auditLog.deleteMany({
                where: {
                  id: rowId,
                  action: "MESSENGER_EVENT_CLAIM",
                  details: existingRow.details
                }
              });
              try {
                await client.auditLog.create({
                  data: {
                    id: rowId,
                    bookingId: null,
                    bookingCode: EVENT_BOOKING_CODE,
                    action: "MESSENGER_EVENT_CLAIM",
                    performedBy: psid,
                    details: serialized
                  }
                });
                this.markEventProcessed(claimRecord);
                return { acquired: true, backend: "postgresql" };
              } catch (retryErr) {
                if (isUniqueConstraintError(retryErr)) {
                  return { acquired: false, existing, backend: "postgresql" };
                }
              }
            }
            return { acquired: false, existing, backend: "postgresql" };
          } catch {
            return { acquired: false, existing: null, backend: "postgresql" };
          }
        }
        console.warn("[Messenger SessionStore] Atomic event claim DB error, falling back to local:", err?.message || err);
      }
    }
    const localExisting = this.getProcessedEvent(eventKey, psid);
    if (localExisting && isClaimCurrentlyBlocking(localExisting)) {
      return { acquired: false, existing: localExisting, backend: "local" };
    }
    this.markEventProcessed(claimRecord);
    return { acquired: true, backend: "local" };
  },
  /**
   * Releases an incomplete `IN_PROGRESS` claim if booking/DB temporarily errored before finalization.
   * Never deletes a completed `PROCESSED` event record.
   */
  async releaseEventClaimAsync(psid, eventKey) {
    if (!eventKey) return;
    const store = readStore();
    const composite = buildCompositeEventKey(psid, eventKey);
    if (store.processedEvents[composite]?.status === "IN_PROGRESS") {
      delete store.processedEvents[composite];
      writeStore(store);
    }
    const client = getActivePrismaClient();
    if (client) {
      try {
        await client.auditLog.deleteMany({
          where: {
            id: getEventRowId(psid, eventKey),
            action: "MESSENGER_EVENT_CLAIM"
          }
        });
      } catch {
      }
    }
  },
  /**
   * Acquires a distributed per-PSID mutex in PostgreSQL `audit_logs` (`ms-lock:${psid}`)
   * so sequential messages from the same customer are strictly ordered even across multiple Serverless instances.
   */
  async acquirePsidLockAsync(psid, options) {
    const token = `${Date.now()}-${crypto2.randomBytes(6).toString("hex")}`;
    const ttlMs = options?.ttlMs ?? DEFAULT_PSID_LOCK_TTL_MS;
    const waitTimeoutMs = options?.waitTimeoutMs ?? DEFAULT_PSID_LOCK_WAIT_MS;
    const deadline = Date.now() + waitTimeoutMs;
    const client = getActivePrismaClient();
    if (client) {
      const lockRowId = getLockRowId(psid);
      while (true) {
        const now = Date.now();
        try {
          await client.auditLog.create({
            data: {
              id: lockRowId,
              bookingId: null,
              bookingCode: LOCK_BOOKING_CODE,
              action: "PSID_LOCK",
              performedBy: token,
              details: JSON.stringify({
                psid,
                token,
                expiresAtMs: now + ttlMs
              })
            }
          });
          return { acquired: true, psid, token, backend: "postgresql" };
        } catch (err) {
          if (!isUniqueConstraintError(err)) {
            console.warn("[Messenger SessionStore] Distributed lock DB error, using local fallback:", err?.message || err);
            break;
          }
          try {
            const existingLock = await client.auditLog.findUnique({ where: { id: lockRowId } });
            if (existingLock?.details) {
              const parsed = JSON.parse(existingLock.details);
              if (typeof parsed?.expiresAtMs === "number" && parsed.expiresAtMs < Date.now()) {
                await client.auditLog.deleteMany({
                  where: {
                    id: lockRowId,
                    performedBy: existingLock.performedBy
                  }
                });
                continue;
              }
            }
          } catch {
          }
          if (Date.now() >= deadline) {
            return { acquired: false, psid, token, backend: "postgresql" };
          }
          await sleep(35 + Math.floor(Math.random() * 35));
        }
      }
    }
    const localKey = `psid-lock:${psid}`;
    while (activeLocks.has(localKey)) {
      if (Date.now() >= deadline) {
        return { acquired: false, psid, token, backend: "local" };
      }
      await sleep(15);
    }
    activeLocks.add(localKey);
    return { acquired: true, psid, token, backend: "local" };
  },
  async releasePsidLockAsync(handle) {
    if (!handle?.acquired) return;
    if (handle.backend === "postgresql") {
      const client = getActivePrismaClient();
      if (client) {
        try {
          await client.auditLog.deleteMany({
            where: {
              id: getLockRowId(handle.psid),
              performedBy: handle.token
            }
          });
        } catch {
        }
      }
    }
    activeLocks.delete(`psid-lock:${handle.psid}`);
  },
  acquireLock(lockKey) {
    if (!lockKey || activeLocks.has(lockKey)) return false;
    activeLocks.add(lockKey);
    return true;
  },
  releaseLock(lockKey) {
    activeLocks.delete(lockKey);
  },
  clearAllForTests() {
    activeLocks.clear();
    const filePath = getSessionStoreFilePath();
    if (fs4.existsSync(filePath)) {
      fs4.unlinkSync(filePath);
    }
  }
};

// src/server/messengerBookingFlow.ts
var MINIMUM_ORDER_MEALS = 50;
var MEALS_PER_CAROUSEL_PAGE = 7;
var EXPLICIT_BOOKING_PAYLOADS = /* @__PURE__ */ new Set([
  "GET_STARTED",
  "START_BOOKING",
  "ORDER_NOW",
  "INSTANT_ORDER",
  "BACK_TO_CATEGORIES",
  "BACK_TO_MENU",
  "MENU_ALL",
  "ADD_MORE_MEALS",
  "VIEW_CART",
  "CART_CLEAR",
  "CART_MANAGE_LIST",
  "PROCEED_CHECKOUT",
  "TRACK_BOOKING",
  "TRACK_ANOTHER_BOOKING",
  "EDIT_DETAILS",
  "BACK_TO_SUMMARY"
]);
function isStaleDraftAction(command, rawPayload) {
  const value = (rawPayload || command || "").trim();
  if (!value) return false;
  if (value === "PROCEED_CHECKOUT" || value === "CART_CLEAR" || value === "CART_MANAGE_LIST" || value === "EDIT_DETAILS" || value === "BACK_TO_SUMMARY" || value === "SKIP_NOTES" || value === "KEEP_NOTES" || value === "EDIT") {
    return true;
  }
  return value.startsWith("SELECT_QTY:") || value.startsWith("DRINK:") || value.startsWith("SWEET:") || value.startsWith("CART_INC_10:") || value.startsWith("CART_REMOVE:") || value.startsWith("CART_EDIT_QTY:") || value.startsWith("CART_DELTA:") || value.startsWith("CART_SET_QTY:") || value.startsWith("EDIT_FIELD:") || value.startsWith("GOV:") || value.startsWith("EVENT:");
}
function isOutOfStepStalePayload(command, rawPayload, session) {
  const token = (rawPayload || command || "").trim();
  if (!token) return false;
  if (token.startsWith("SELECT_QTY:")) {
    return session.step !== "SELECTING_QTY" || !session.pendingMealCode;
  }
  if (token.startsWith("DRINK:")) {
    return session.step !== "SELECTING_DRINK" || !session.pendingMealCode || !session.pendingQuantity;
  }
  if (token.startsWith("SWEET:")) {
    return session.step !== "SELECTING_SWEET" || !session.pendingMealCode || !session.pendingQuantity;
  }
  if (token.startsWith("CART_DELTA:") || token.startsWith("CART_SET_QTY:")) {
    return session.step !== "CART_EDIT_ITEM";
  }
  if (token.startsWith("EDIT_FIELD:") || token === "EDIT_DETAILS" || token === "BACK_TO_SUMMARY") {
    return session.step !== "AWAITING_CONFIRMATION";
  }
  if (token === "SKIP_NOTES" || token === "KEEP_NOTES") {
    return session.step !== "COLLECT_NOTES";
  }
  if (token.startsWith("GOV:")) {
    return session.step !== "COLLECT_GOVERNORATE";
  }
  if (token.startsWith("EVENT:")) {
    return session.step !== "COLLECT_EVENT_NAME";
  }
  return false;
}
var psidSerializationTails = /* @__PURE__ */ new Map();
async function runSerializedByPsid(psid, task) {
  const previous = psidSerializationTails.get(psid) || Promise.resolve();
  const current = previous.catch(() => void 0).then(task);
  const trackedTail = current.then(
    () => void 0,
    () => void 0
  );
  psidSerializationTails.set(psid, trackedTail);
  try {
    return await current;
  } finally {
    if (psidSerializationTails.get(psid) === trackedTail) {
      psidSerializationTails.delete(psid);
    }
  }
}
function isExplicitBookingIntent(command, rawPayload) {
  const payload = (rawPayload || "").trim();
  if (payload && (EXPLICIT_BOOKING_PAYLOADS.has(payload) || payload.startsWith("SELECT_MEAL:") || payload.startsWith("MEAL_DETAILS:") || payload.startsWith("MENU_PAGE:") || payload.startsWith("SELECT_QTY:") || payload.startsWith("DRINK:") || payload.startsWith("SWEET:") || payload.startsWith("EDIT_FIELD:") || payload.startsWith("GOV:") || payload.startsWith("EVENT:") || payload === "SKIP_NOTES" || payload === "KEEP_NOTES" || payload.startsWith("TRACK_BOOKING:") || payload.startsWith("CART_"))) {
    return true;
  }
  const normalized = normalizeArabicDigits((command || "").trim());
  if (!normalized) return false;
  if (EXPLICIT_BOOKING_PAYLOADS.has(normalized) || normalized.startsWith("SELECT_MEAL:") || normalized.startsWith("MEAL_DETAILS:") || normalized.startsWith("MENU_PAGE:") || normalized.startsWith("SELECT_QTY:") || normalized.startsWith("DRINK:") || normalized.startsWith("SWEET:") || normalized.startsWith("EDIT_FIELD:") || normalized.startsWith("TRACK_BOOKING:") || normalized.startsWith("CART_")) {
    return true;
  }
  if (/\bSale[-\s]?(0?[1-9]|1[0-8])\b/i.test(normalized)) {
    return true;
  }
  if (/^(بدء حجز جديد|بدء حجز|ابدأ حجز|ابدا حجز|حجز جديد|حجز وجبات|احجز وجبات|احجز الآن|احجز الان|حجز|احجز|ابدأ الطلب|ابدا الطلب|طلب جديد|طلب حجز|طلب وجبات|اطلب فورًا|اطلب فورا|أطلب فورًا|أطلب فورا|اطلب الآن|اطلب الان|أطلب الآن|أطلب الان|اطلب وجبات|أطلب وجبات|عايز احجز|عاوز احجز|عايزة احجز|اريد حجز|أريد حجز|ابغى احجز|عايز اطلب|عاوز اطلب|ميكس بوكس|سندوتش بوكس|ساندوتش بوكس|متابعة الحجز|متابعة حالة الحجز|تتبع الحجز|متابعة الطلب|حالة الحجز|متابعة حجز آخر|ادخال رقم حجز آخر|إدخال رقم حجز آخر|العودة للقائمة الرئيسية|القائمة الرئيسية|العودة للأقسام|العوده للاقسام|mix\s*box|sandwich\s*box|start\s*booking|book\s*now|order\s*now|new\s*booking|track\s*booking)$/i.test(
    normalized
  )) {
    return true;
  }
  if (/(عايز|عاوز|عايزة|اريد|أريد|محتاج|محتاجه|ممكن)\s+(احجز|أحجز|حجز|اطلب|أطلب|اتابع|أتابع)(\s+(وجب|بوكس|اوردر|أوردر|كاترينج|مناسب|حجز|طلب))?/i.test(
    normalized
  )) {
    return true;
  }
  if (/^(احجز|أحجز|بدء حجز|عمل حجز|متابعة حجز)\s+/i.test(normalized)) {
    return true;
  }
  return false;
}
async function handleMessengerHandoverEvent(notification) {
  const psid = (notification.psid || "").trim();
  if (!psid) return "AGENT";
  const session = await messengerSessionStore.getSessionAsync(psid);
  const agentAppId = getHandoverTargetAppId();
  const ourAppId = (process.env.META_APP_ID || "").trim();
  let nextOwner = resolveSessionThreadOwner(session);
  if (notification.type === "take_thread_control") {
    if (ourAppId && notification.newOwnerAppId === ourAppId) {
      nextOwner = "BOOKING_FLOW";
    } else {
      nextOwner = "AGENT";
    }
  } else if (notification.type === "pass_thread_control") {
    if (notification.newOwnerAppId && notification.newOwnerAppId === agentAppId) {
      nextOwner = "AGENT";
    } else if (ourAppId && notification.newOwnerAppId === ourAppId) {
      nextOwner = "BOOKING_FLOW";
    } else if (notification.newOwnerAppId) {
      nextOwner = "AGENT";
    }
  }
  session.threadOwner = nextOwner;
  await messengerSessionStore.saveSessionAsync(session);
  return nextOwner;
}
function calculateMessengerCartPricing(cartItems, mealsPool) {
  const pricedItems = [];
  let totalMealsCount = 0;
  let totalDistributorPrice = 0;
  for (const item of cartItems) {
    const meal = mealsPool.find(
      (m) => m.code.toLowerCase() === item.mealCode.toLowerCase() && m.isActive
    );
    if (!meal) {
      throw new Error(`\u0627\u0644\u0648\u062C\u0628\u0629 ${item.mealCode} \u063A\u064A\u0631 \u0645\u062A\u0648\u0641\u0631\u0629 \u062D\u0627\u0644\u064A\u0627\u064B \u0641\u064A \u0627\u0644\u0645\u0646\u064A\u0648 \u0627\u0644\u0631\u0633\u0645\u064A`);
    }
    const quantity = Math.max(1, Math.floor(Number(item.quantity) || 0));
    const sweetOpt = item.orientalSweetOption === "add_with_juice" || item.orientalSweetOption === "replace_juice" ? item.orientalSweetOption : "none";
    const effectiveDrink = sweetOpt === "replace_juice" ? "standard" : item.drinkOption === "no_juice" || item.drinkOption === "pepsi" ? item.drinkOption : "standard";
    let sweetDelta = 0;
    let sweetLabel = void 0;
    if (sweetOpt === "add_with_juice") {
      sweetDelta = CELEBRE_CONFIG.orientalSweetAdjustments.addWithJuiceCustomer;
      sweetLabel = ORIENTAL_SWEET_CONFIG.add_with_juice.customerLabel;
    } else if (sweetOpt === "replace_juice") {
      sweetDelta = CELEBRE_CONFIG.orientalSweetAdjustments.replaceJuiceCustomer;
      sweetLabel = ORIENTAL_SWEET_CONFIG.replace_juice.customerLabel;
    }
    let drinkDelta = 0;
    let drinkLabel = "\u0639\u0635\u064A\u0631 \u062C\u0647\u064A\u0646\u0629";
    if (sweetOpt === "replace_juice") {
      drinkLabel = "\u0627\u0644\u0639\u0635\u064A\u0631 \u0645\u0633\u062A\u0628\u062F\u0644 \u0628\u0642\u0637\u0639\u0629 \u0634\u0631\u0642\u064A (+15 \u062C)";
    } else if (meal.hasJuice) {
      if (effectiveDrink === "no_juice") {
        drinkDelta = -CELEBRE_CONFIG.drinkAdjustments.noJuiceDiscount;
        drinkLabel = "\u0628\u062F\u0648\u0646 \u0639\u0635\u064A\u0631 (-5 \u062C)";
      } else if (effectiveDrink === "pepsi") {
        drinkDelta = CELEBRE_CONFIG.drinkAdjustments.pepsiExtra;
        drinkLabel = `\u0627\u0633\u062A\u0628\u062F\u0627\u0644 \u0628\u0643\u0627\u0646\u0632 (+${CELEBRE_CONFIG.drinkAdjustments.pepsiExtra} \u062C)`;
      }
    }
    const unitDistributorPrice = Math.max(0, meal.distributorPrice + drinkDelta + sweetDelta);
    const lineTotalDistributorPrice = unitDistributorPrice * quantity;
    totalMealsCount += quantity;
    totalDistributorPrice += lineTotalDistributorPrice;
    pricedItems.push({
      mealCode: meal.code,
      mealName: meal.name,
      quantity,
      drinkOption: effectiveDrink,
      orientalSweetOption: sweetOpt,
      unitDistributorPrice,
      lineTotalDistributorPrice,
      drinkLabel,
      orientalSweetLabel: sweetLabel
    });
  }
  return {
    items: pricedItems,
    totalMealsCount,
    totalDistributorPrice,
    meetsMinimumOrder: totalMealsCount >= MINIMUM_ORDER_MEALS,
    missingMealsCount: Math.max(0, MINIMUM_ORDER_MEALS - totalMealsCount)
  };
}
function normalizeArabicDigits(input) {
  const map = {
    "\u0660": "0",
    "\u0661": "1",
    "\u0662": "2",
    "\u0663": "3",
    "\u0664": "4",
    "\u0665": "5",
    "\u0666": "6",
    "\u0667": "7",
    "\u0668": "8",
    "\u0669": "9"
  };
  return input.replace(/[٠-٩]/g, (ch) => map[ch] || ch);
}
function parseExplicitDate(raw) {
  const cleaned = normalizeArabicDigits(raw).trim();
  const iso = cleaned.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/);
  if (iso) {
    const year = Number(iso[1]);
    const month = Number(iso[2]);
    const day = Number(iso[3]);
    if (isValidCalendarDate(year, month, day)) {
      return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    }
    return null;
  }
  const dmy = cleaned.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/);
  if (dmy) {
    const day = Number(dmy[1]);
    const month = Number(dmy[2]);
    const year = Number(dmy[3]);
    if (isValidCalendarDate(year, month, day)) {
      return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    }
  }
  return null;
}
function isValidCalendarDate(year, month, day) {
  if (year < 2026 || year > 2035 || month < 1 || month > 12 || day < 1 || day > 31) {
    return false;
  }
  const dt = new Date(Date.UTC(year, month - 1, day));
  return dt.getUTCFullYear() === year && dt.getUTCMonth() === month - 1 && dt.getUTCDate() === day;
}
function parseExplicitTime(raw) {
  const cleaned = normalizeArabicDigits(raw).trim().toLowerCase();
  const hhmm = cleaned.match(/^(\d{1,2}):(\d{2})(?:\s*(am|pm|ص|م|صباحا|صباحاً|مساء|مساءً|ظهرا|ظهراً|عصرا|عصراً))?$/i);
  if (hhmm) {
    let hours = Number(hhmm[1]);
    const minutes = Number(hhmm[2]);
    const period = (hhmm[3] || "").toLowerCase();
    if (minutes < 0 || minutes > 59) return null;
    if (["pm", "\u0645", "\u0645\u0633\u0627\u0621", "\u0645\u0633\u0627\u0621\u064B", "\u0638\u0647\u0631\u0627", "\u0638\u0647\u0631\u0627\u064B", "\u0639\u0635\u0631\u0627", "\u0639\u0635\u0631\u0627\u064B"].includes(period)) {
      if (hours >= 1 && hours <= 11) hours += 12;
    } else if (["am", "\u0635", "\u0635\u0628\u0627\u062D\u0627", "\u0635\u0628\u0627\u062D\u0627\u064B"].includes(period)) {
      if (hours === 12) hours = 0;
    }
    if (hours < 0 || hours > 23) return null;
    return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
  }
  const hourOnly = cleaned.match(/^(\d{1,2})\s*(am|pm|ص|م|صباحا|صباحاً|مساء|مساءً|ظهرا|ظهراً|عصرا|عصراً)$/i);
  if (hourOnly) {
    let hours = Number(hourOnly[1]);
    const period = hourOnly[2].toLowerCase();
    if (["pm", "\u0645", "\u0645\u0633\u0627\u0621", "\u0645\u0633\u0627\u0621\u064B", "\u0638\u0647\u0631\u0627", "\u0638\u0647\u0631\u0627\u064B", "\u0639\u0635\u0631\u0627", "\u0639\u0635\u0631\u0627\u064B"].includes(period)) {
      if (hours >= 1 && hours <= 11) hours += 12;
    } else if (["am", "\u0635", "\u0635\u0628\u0627\u062D\u0627", "\u0635\u0628\u0627\u062D\u0627\u064B"].includes(period)) {
      if (hours === 12) hours = 0;
    }
    if (hours < 0 || hours > 23) return null;
    return `${String(hours).padStart(2, "0")}:00`;
  }
  return null;
}
function parseEgyptianPhone(raw) {
  const digits = normalizeArabicDigits(raw).replace(/\D/g, "");
  const withoutCountry = digits.startsWith("20") && digits.length === 12 ? digits.slice(2) : digits;
  if (/^01[0125]\d{8}$/.test(withoutCountry)) {
    return withoutCountry;
  }
  return null;
}
function parseMealSelectionText(text, meals) {
  const normalized = normalizeArabicDigits(text).trim();
  const codeMatch = normalized.match(/Sale[-\s]?(\d{1,2})/i);
  let targetMeal;
  if (codeMatch) {
    const padded = String(Number(codeMatch[1])).padStart(2, "0");
    const code = `Sale-${padded}`;
    targetMeal = meals.find((m) => m.code.toLowerCase() === code.toLowerCase() && m.isActive);
  } else if (/^\d{1,2}$/.test(normalized)) {
    const num = Number(normalized);
    if (num >= 1 && num <= 18) {
      const code = `Sale-${String(num).padStart(2, "0")}`;
      targetMeal = meals.find((m) => m.code.toLowerCase() === code.toLowerCase() && m.isActive);
    }
  }
  if (!targetMeal) return null;
  const rest = normalized.replace(/Sale[-\s]?\d{1,2}/i, "").trim();
  const qtyMatch = rest.match(/(\d+)/);
  const quantity = qtyMatch ? Number(qtyMatch[1]) : void 0;
  let drinkOption;
  if (/بيبسي|pepsi/i.test(normalized)) drinkOption = "pepsi";
  else if (/بدون\s*عصير|no[_\s]?juice/i.test(normalized)) drinkOption = "no_juice";
  else if (/عصير|standard/i.test(normalized)) drinkOption = "standard";
  let orientalSweetOption;
  if (/استبدال.*شرقي|replace[_\s]?juice/i.test(normalized)) orientalSweetOption = "replace_juice";
  else if (/اضافة.*شرقي|إضافة.*شرقي|شرقي|add[_\s]?with[_\s]?juice/i.test(normalized)) {
    orientalSweetOption = "add_with_juice";
  }
  return {
    mealCode: targetMeal.code,
    quantity: quantity && quantity > 0 ? quantity : void 0,
    drinkOption,
    orientalSweetOption
  };
}
function toAbsolutePublicImageUrl(imgPath) {
  const raw = (imgPath || "").trim();
  if (raw.startsWith("https://")) return raw;
  if (raw.startsWith("/")) return `${SITE_URL}${raw}`;
  return `${SITE_URL}${CELEBRE_CONFIG.boxImage}`;
}
function getSortedActiveMeals(meals) {
  return meals.filter((m) => m.isActive).sort((a, b) => a.code.localeCompare(b.code, void 0, { numeric: true }));
}
function buildWelcomeCategoryReply(introPrefix) {
  const header = introPrefix ? `${introPrefix}

` : "";
  const text = `${header}${CELEBRE_CONFIG.name}
\xAB${CELEBRE_CONFIG.tagline}\xBB

\u0623\u0647\u0644\u0627\u064B \u0628\u0643! \u064A\u0645\u0643\u0646\u0643 \u0627\u0633\u062A\u0643\u0645\u0627\u0644 \u062D\u062C\u0632 \u0639\u0631\u0648\u0636 \u0648\u062C\u0628\u0627\u062A \u0627\u0644\u0645\u0646\u0627\u0633\u0628\u0627\u062A (20 \u0639\u0631\u0636\u064B\u0627 \u0645\u0639\u062A\u0645\u062F\u064B\u0627 \u0645\u0646 Sale-01 \u0625\u0644\u0649 Sale-20) \u0628\u0627\u0644\u0643\u0627\u0645\u0644 \u0647\u0646\u0627 \u062F\u0627\u062E\u0644 \u0645\u0627\u0633\u0646\u062C\u0631 (\u0627\u0644\u062D\u062F \u0627\u0644\u0623\u062F\u0646\u0649 \u0644\u0644\u0637\u0644\u0628 ${MINIMUM_ORDER_MEALS} \u0648\u062C\u0628\u0629).
\u0627\u0636\u063A\u0637 \u0644\u0639\u0631\u0636 \u0627\u0644\u0642\u0627\u0626\u0645\u0629 \u0627\u0644\u0631\u0633\u0645\u064A\u0629:`;
  const attachment = {
    type: "template",
    payload: {
      template_type: "generic",
      image_aspect_ratio: "square",
      elements: [
        {
          title: `${CELEBRE_CONFIG.name} \u2014 \u0648\u062C\u0628\u0627\u062A \u0627\u0644\u0645\u0646\u0627\u0633\u0628\u0627\u062A`,
          subtitle: `\xAB${CELEBRE_CONFIG.tagline}\xBB \u2022 20 \u0639\u0631\u0636\u064B\u0627 \u0645\u0639\u062A\u0645\u062F\u064B\u0627 \u2022 \u0627\u0644\u062D\u062F \u0627\u0644\u0623\u062F\u0646\u0649 ${MINIMUM_ORDER_MEALS} \u0648\u062C\u0628\u0629`,
          image_url: toAbsolutePublicImageUrl(CELEBRE_CONFIG.boxImage),
          default_action: {
            type: "web_url",
            url: `${SITE_URL}/menu/`
          },
          buttons: [
            {
              type: "postback",
              title: "\u0639\u0631\u0636 \u0627\u0644\u0642\u0627\u0626\u0645\u0629 (20 \u0639\u0631\u0636\u064B\u0627)",
              payload: "MENU_PAGE:standard:1"
            },
            {
              type: "postback",
              title: "\u0645\u062A\u0627\u0628\u0639\u0629 \u0627\u0644\u062D\u062C\u0632",
              payload: "TRACK_BOOKING"
            },
            {
              type: "web_url",
              title: "\u0645\u0648\u0642\u0639 \u0633\u064A\u0644\u064A\u0628\u0631\u064A \u0627\u0644\u0631\u0633\u0645\u064A",
              url: `${SITE_URL}/`
            }
          ]
        }
      ]
    }
  };
  const quickReplies = [
    { content_type: "text", title: "\u0627\u0644\u0639\u0631\u0648\u0636 (1-7)", payload: "MENU_PAGE:standard:1" },
    { content_type: "text", title: "\u0627\u0644\u0639\u0631\u0648\u0636 (8-14)", payload: "MENU_PAGE:standard:2" },
    { content_type: "text", title: "\u0627\u0644\u0639\u0631\u0648\u0636 (15-19)", payload: "MENU_PAGE:standard:3" }
  ];
  return { text, attachment, quickReplies };
}
function buildCategoryMenuReply(meals, _category = "standard", requestedPage = 1, cartTotalMealsCount = 0) {
  const filtered = getSortedActiveMeals(meals);
  const totalPages = Math.max(1, Math.ceil(filtered.length / MEALS_PER_CAROUSEL_PAGE));
  const page = Math.min(Math.max(1, Math.floor(requestedPage)), totalPages);
  const startIdx = (page - 1) * MEALS_PER_CAROUSEL_PAGE;
  const pageMeals = filtered.slice(startIdx, startIdx + MEALS_PER_CAROUSEL_PAGE);
  const firstCode = pageMeals[0]?.code || "Sale-01";
  const lastCode = pageMeals[pageMeals.length - 1]?.code || "Sale-20";
  const sectionTitle = `\u0627\u0644\u0639\u0631\u0648\u0636 \u0627\u0644\u0631\u0633\u0645\u064A\u0629 \u0627\u0644\u0645\u0639\u062A\u0645\u062F\u0629 \u2014 \u0635\u0641\u062D\u0629 ${page}/${totalPages} (${firstCode} \u0625\u0644\u0649 ${lastCode})`;
  const formatMealTitle = (code, name) => !name || name === code ? code : `${code} \u2014 ${name}`;
  const lines = pageMeals.map(
    (m) => `\u2022 ${formatMealTitle(m.code, m.name)}
  \u0627\u0644\u0633\u0639\u0631: ${m.distributorPrice} \u062C | ${m.ingredients}`
  );
  const text = `${sectionTitle}
\u062A\u064F\u0639\u0628\u0623 \u062C\u0645\u064A\u0639 \u0627\u0644\u0648\u062C\u0628\u0627\u062A \u0641\u064A \u0627\u0644\u0639\u0644\u0628\u0629 \u0627\u0644\u0628\u064A\u0636\u0627\u0621 \u0627\u0644\u0631\u0633\u0645\u064A\u0629 \u0627\u0644\u0645\u0639\u062A\u0645\u062F\u0629:

${lines.join("\n\n")}

\u062A\u0646\u0628\u064A\u0647 \u0627\u0644\u0625\u0636\u0627\u0641\u0627\u062A \u0639\u0646\u062F \u0627\u062E\u062A\u064A\u0627\u0631 \u0627\u0644\u0648\u062C\u0628\u0629:
\u2022 \u062D\u0630\u0641 \u0627\u0644\u0639\u0635\u064A\u0631 \u062F\u0648\u0646 \u0628\u062F\u064A\u0644: \u062E\u0635\u0645 ${CELEBRE_CONFIG.drinkAdjustments.noJuiceDiscount} \u062C
\u2022 \u0627\u0633\u062A\u0628\u062F\u0627\u0644 \u0627\u0644\u0639\u0635\u064A\u0631 \u0628\u0643\u0627\u0646\u0632: +${CELEBRE_CONFIG.drinkAdjustments.pepsiExtra} \u062C \u0635\u0627\u0641\u064A
\u2022 \u062D\u0644\u0648\u0649 \u0634\u0631\u0642\u064A: +${CELEBRE_CONFIG.orientalSweetAdjustments.addWithJuiceCustomer} \u062C \u0645\u0639 \u0627\u0644\u0639\u0635\u064A\u0631 | +${CELEBRE_CONFIG.orientalSweetAdjustments.replaceJuiceCustomer} \u062C \u0628\u062F\u0644\u0627\u064B \u0645\u0646 \u0627\u0644\u0639\u0635\u064A\u0631

\u0627\u062E\u062A\u0631 \u0627\u0644\u0648\u062C\u0628\u0629 \u0645\u0646 \u0627\u0644\u0628\u0637\u0627\u0642\u0627\u062A \u0623\u0639\u0644\u0627\u0647 \u0623\u0648 \u0627\u0643\u062A\u0628 \u0643\u0648\u062F\u0647\u0627 (\u0645\u062B\u0627\u0644: Sale-11):`;
  const elements = pageMeals.map((meal) => ({
    title: !meal.name || meal.name === meal.code ? meal.code : `${meal.code} | ${meal.name}`,
    subtitle: `${meal.distributorPrice} \u062C \u2022 ${meal.ingredients}`,
    image_url: toAbsolutePublicImageUrl(meal.image),
    default_action: {
      type: "web_url",
      url: getMealCanonicalUrl(meal.code)
    },
    buttons: [
      {
        type: "postback",
        title: "\u0627\u062E\u062A\u064A\u0627\u0631 \u0627\u0644\u0648\u062C\u0628\u0629",
        payload: `SELECT_MEAL:${meal.code}`
      },
      {
        type: "postback",
        title: "\u0627\u0644\u0645\u0643\u0648\u0646\u0627\u062A \u0648\u0627\u0644\u062A\u0641\u0627\u0635\u064A\u0644",
        payload: `MEAL_DETAILS:${meal.code}`
      },
      {
        type: "web_url",
        title: "\u0639\u0631\u0636 \u0628\u0627\u0644\u0645\u0648\u0642\u0639",
        url: getMealCanonicalUrl(meal.code)
      }
    ]
  }));
  const attachment = elements.length > 0 ? {
    type: "template",
    payload: {
      template_type: "generic",
      image_aspect_ratio: "square",
      elements
    }
  } : void 0;
  const quickReplies = [];
  for (let p = 1; p <= totalPages; p++) {
    if (p === page) continue;
    const pStart = (p - 1) * MEALS_PER_CAROUSEL_PAGE + 1;
    const pEnd = Math.min(filtered.length, p * MEALS_PER_CAROUSEL_PAGE);
    quickReplies.push({
      content_type: "text",
      title: `\u0627\u0644\u0639\u0631\u0648\u0636 (${pStart}-${pEnd})`,
      payload: `MENU_PAGE:standard:${p}`
    });
  }
  quickReplies.push({
    content_type: "text",
    title: "\u0627\u0644\u0642\u0627\u0626\u0645\u0629 \u0627\u0644\u0631\u0626\u064A\u0633\u064A\u0629",
    payload: "BACK_TO_CATEGORIES"
  });
  if (cartTotalMealsCount > 0) {
    quickReplies.push({
      content_type: "text",
      title: `\u0645\u0631\u0627\u062C\u0639\u0629 \u0627\u0644\u0633\u0644\u0629 (${cartTotalMealsCount})`.slice(0, 20),
      payload: "VIEW_CART"
    });
  }
  if (cartTotalMealsCount >= MINIMUM_ORDER_MEALS) {
    quickReplies.push({
      content_type: "text",
      title: "\u0625\u062A\u0645\u0627\u0645 \u0627\u0644\u0637\u0644\u0628",
      payload: "PROCEED_CHECKOUT"
    });
  }
  return { page, totalPages, text, attachment, quickReplies };
}
function buildMealDetailReply(meal) {
  const text = `${!meal.name || meal.name === meal.code ? meal.code : `${meal.code} \u2014 ${meal.name}`}
\u0627\u0644\u0633\u0639\u0631 \u0627\u0644\u0645\u0639\u062A\u0645\u062F: ${meal.distributorPrice} \u062C\u0646\u064A\u0647 \u0645\u0635\u0631\u064A

\u0627\u0644\u0645\u0643\u0648\u0646\u0627\u062A \u0627\u0644\u0631\u0633\u0645\u064A\u0629:
${meal.ingredients}

\u0627\u0644\u062A\u0639\u0628\u0626\u0629: \u0627\u0644\u0639\u0644\u0628\u0629 \u0627\u0644\u0628\u064A\u0636\u0627\u0621 \u0627\u0644\u0631\u0633\u0645\u064A\u0629 \u0627\u0644\u0645\u0639\u062A\u0645\u062F\u0629 \u0645\u0646 \u0633\u064A\u0644\u064A\u0628\u0631\u064A \u0643\u0627\u062A\u0631\u064A\u0646\u062C.
\u0627\u0644\u062A\u0639\u062F\u064A\u0644\u0627\u062A \u0627\u0644\u0645\u062A\u0627\u062D\u0629: \u0628\u062F\u0648\u0646 \u0639\u0635\u064A\u0631 (-${CELEBRE_CONFIG.drinkAdjustments.noJuiceDiscount} \u062C) \u2022 \u0643\u0627\u0646\u0632 (+${CELEBRE_CONFIG.drinkAdjustments.pepsiExtra} \u062C) \u2022 \u0634\u0631\u0642\u064A (+${CELEBRE_CONFIG.orientalSweetAdjustments.replaceJuiceCustomer} / +${CELEBRE_CONFIG.orientalSweetAdjustments.addWithJuiceCustomer} \u062C)`;
  const attachment = {
    type: "template",
    payload: {
      template_type: "button",
      text: text.slice(0, 640),
      buttons: [
        {
          type: "postback",
          title: "\u0627\u062E\u062A\u064A\u0627\u0631 \u0647\u0630\u0647 \u0627\u0644\u0648\u062C\u0628\u0629",
          payload: `SELECT_MEAL:${meal.code}`
        },
        {
          type: "postback",
          title: "\u0627\u0644\u0639\u0648\u062F\u0629 \u0644\u0644\u0642\u0627\u0626\u0645\u0629",
          payload: "BACK_TO_MENU"
        },
        {
          type: "web_url",
          title: "\u0639\u0631\u0636 \u0628\u0627\u0644\u0645\u0648\u0642\u0639",
          url: getMealCanonicalUrl(meal.code)
        }
      ]
    }
  };
  const quickReplies = [
    { content_type: "text", title: "\u0627\u062E\u062A\u064A\u0627\u0631 \u0627\u0644\u0648\u062C\u0628\u0629", payload: `SELECT_MEAL:${meal.code}` },
    { content_type: "text", title: "\u0627\u0644\u0639\u0648\u062F\u0629 \u0644\u0644\u0642\u0627\u0626\u0645\u0629", payload: "BACK_TO_MENU" },
    { content_type: "text", title: "\u0627\u0644\u0639\u0648\u062F\u0629 \u0644\u0644\u0623\u0642\u0633\u0627\u0645", payload: "BACK_TO_CATEGORIES" }
  ];
  return { text, attachment, quickReplies };
}
function addOrMergeCartItem(session, newItem) {
  const existing = session.items.find(
    (it) => it.mealCode.toLowerCase() === newItem.mealCode.toLowerCase() && it.drinkOption === newItem.drinkOption && it.orientalSweetOption === newItem.orientalSweetOption
  );
  if (existing) {
    existing.quantity = Math.min(5e3, existing.quantity + newItem.quantity);
  } else {
    session.items.push(newItem);
  }
}
function formatCartText(summary, banner) {
  const lines = summary.items.map((it, idx) => {
    const modText = it.orientalSweetLabel ? it.orientalSweetLabel : it.drinkLabel;
    return `${idx + 1}) ${!it.mealName || it.mealName === it.mealCode ? it.mealCode : `${it.mealCode} \u2014 ${it.mealName}`}
   \u0627\u0644\u0643\u0645\u064A\u0629: ${it.quantity} \u0648\u062C\u0628\u0629 | ${modText}
   \u0633\u0639\u0631 \u0627\u0644\u0648\u062D\u062F\u0629: ${it.unitDistributorPrice} \u062C | \u0627\u0644\u0625\u062C\u0645\u0627\u0644\u064A: ${it.lineTotalDistributorPrice} \u062C`;
  });
  const minNote = summary.meetsMinimumOrder ? `\u2705 \u0627\u0644\u0637\u0644\u0628 \u0645\u0633\u062A\u0648\u0641\u064A \u0627\u0644\u062D\u062F \u0627\u0644\u0623\u062F\u0646\u0649 (${summary.totalMealsCount} \u0648\u062C\u0628\u0629).` : `\u26A0\uFE0F \u0627\u0644\u062D\u062F \u0627\u0644\u0623\u062F\u0646\u0649 \u0644\u0644\u0637\u0644\u0628 ${MINIMUM_ORDER_MEALS} \u0648\u062C\u0628\u0629. \u0627\u0644\u0645\u062A\u0627\u062D \u062D\u0627\u0644\u064A\u0627\u064B ${summary.totalMealsCount} \u0648\u062C\u0628\u0629 (\u0645\u062A\u0628\u0642\u064A ${summary.missingMealsCount} \u0648\u062C\u0628\u0629).`;
  const header = banner ? `${banner}

` : "";
  return `${header}\u{1F6D2} \u0633\u0644\u0629 \u0627\u0644\u0637\u0644\u0628 \u0648\u0645\u0631\u0627\u062C\u0639\u0629 \u0627\u0644\u0623\u0633\u0639\u0627\u0631:
${lines.join("\n")}
-----------------------
\u0625\u062C\u0645\u0627\u0644\u064A \u0627\u0644\u0648\u062C\u0628\u0627\u062A: ${summary.totalMealsCount} \u0648\u062C\u0628\u0629
\u0627\u0644\u0625\u062C\u0645\u0627\u0644\u064A \u0627\u0644\u0646\u0647\u0627\u0626\u064A \u0644\u0644\u0637\u0644\u0628: ${summary.totalDistributorPrice} \u062C\u0646\u064A\u0647 \u0645\u0635\u0631\u064A
${minNote}`;
}
function buildCartReviewReply(items, meals, banner) {
  const summary = calculateMessengerCartPricing(items, meals);
  const text = formatCartText(summary, banner);
  const summaryCard = {
    title: `\u{1F6D2} \u0627\u0644\u0633\u0644\u0629: ${summary.totalMealsCount} \u0648\u062C\u0628\u0629 | ${summary.totalDistributorPrice} \u062C`,
    subtitle: summary.meetsMinimumOrder ? `\u2705 \u0645\u0633\u062A\u0648\u0641\u064A \u0627\u0644\u062D\u062F \u0627\u0644\u0623\u062F\u0646\u0649 (50+) \u2022 \u0627\u0633\u062D\u0628 \u0644\u062A\u0639\u062F\u064A\u0644 \u0623\u0648 \u062D\u0630\u0641 \u0635\u0646\u0641` : `\u26A0\uFE0F \u0645\u062A\u0628\u0642\u064A ${summary.missingMealsCount} \u0648\u062C\u0628\u0629 \u0644\u0644\u062D\u062F \u0627\u0644\u0623\u062F\u0646\u0649 (50) \u2022 \u0627\u0633\u062D\u0628 \u0644\u0644\u062A\u0639\u062F\u064A\u0644`,
    image_url: toAbsolutePublicImageUrl(CELEBRE_CONFIG.boxImage),
    buttons: summary.meetsMinimumOrder ? [
      { type: "postback", title: "\u0625\u062A\u0645\u0627\u0645 \u0627\u0644\u0637\u0644\u0628 \u0627\u0644\u0622\u0646", payload: "PROCEED_CHECKOUT" },
      { type: "postback", title: "\u062A\u0639\u062F\u064A\u0644 / \u062D\u0630\u0641 \u0635\u0646\u0641", payload: "CART_MANAGE_LIST" },
      { type: "postback", title: "\u0625\u0636\u0627\u0641\u0629 \u0648\u062C\u0628\u0629 \u0623\u062E\u0631\u0649", payload: "ADD_MORE_MEALS" }
    ] : [
      { type: "postback", title: "\u0625\u0636\u0627\u0641\u0629 \u0648\u062C\u0628\u0629 \u0623\u062E\u0631\u0649", payload: "ADD_MORE_MEALS" },
      { type: "postback", title: "\u062A\u0639\u062F\u064A\u0644 / \u062D\u0630\u0641 \u0635\u0646\u0641", payload: "CART_MANAGE_LIST" },
      { type: "postback", title: "\u062A\u0641\u0631\u064A\u063A \u0627\u0644\u0633\u0644\u0629", payload: "CART_CLEAR" }
    ]
  };
  const itemCards = summary.items.slice(0, 9).map((it, idx) => {
    const mealObj = meals.find((m) => m.code.toLowerCase() === it.mealCode.toLowerCase());
    const modText = it.orientalSweetLabel ? it.orientalSweetLabel : it.drinkLabel;
    return {
      title: `${idx + 1}) ${it.mealCode} \xD7 ${it.quantity} = ${it.lineTotalDistributorPrice} \u062C`,
      subtitle: `${it.unitDistributorPrice} \u062C/\u0648\u062C\u0628\u0629 \u2022 ${modText}`,
      image_url: toAbsolutePublicImageUrl(mealObj?.image),
      buttons: [
        { type: "postback", title: "\u062A\u0639\u062F\u064A\u0644 \u0627\u0644\u0643\u0645\u064A\u0629", payload: `CART_EDIT_QTY:${idx}` },
        { type: "postback", title: "+10 \u0648\u062C\u0628\u0627\u062A", payload: `CART_INC_10:${idx}` },
        { type: "postback", title: "\u062D\u0630\u0641 \u0627\u0644\u0635\u0646\u0641", payload: `CART_REMOVE:${idx}` }
      ]
    };
  });
  const attachment = {
    type: "template",
    payload: {
      template_type: "generic",
      image_aspect_ratio: "square",
      elements: [summaryCard, ...itemCards]
    }
  };
  const quickReplies = [
    ...summary.meetsMinimumOrder ? [{ content_type: "text", title: "\u0625\u062A\u0645\u0627\u0645 \u0627\u0644\u0637\u0644\u0628", payload: "PROCEED_CHECKOUT" }] : [],
    { content_type: "text", title: "\u062A\u0639\u062F\u064A\u0644 / \u062D\u0630\u0641 \u0635\u0646\u0641", payload: "CART_MANAGE_LIST" },
    { content_type: "text", title: "\u0625\u0636\u0627\u0641\u0629 \u0648\u062C\u0628\u0629 \u0623\u062E\u0631\u0649", payload: "ADD_MORE_MEALS" },
    { content_type: "text", title: "\u0627\u0644\u0639\u0648\u062F\u0629 \u0644\u0644\u0623\u0642\u0633\u0627\u0645", payload: "BACK_TO_CATEGORIES" }
  ];
  return { summary, text, attachment, quickReplies };
}
function buildCartItemEditPrompt(session, idx, meals) {
  const item = session.items[idx];
  const priced = calculateMessengerCartPricing([item], meals).items[0];
  const modText = priced.orientalSweetLabel ? priced.orientalSweetLabel : priced.drinkLabel;
  const text = `\u062A\u0639\u062F\u064A\u0644 \u0627\u0644\u0635\u0646\u0641 \u0631\u0642\u0645 ${idx + 1}: ${!priced.mealName || priced.mealName === priced.mealCode ? priced.mealCode : `${priced.mealCode} \u2014 ${priced.mealName}`}
\u0627\u0644\u0643\u0645\u064A\u0629 \u0627\u0644\u062D\u0627\u0644\u064A\u0629: ${priced.quantity} \u0648\u062C\u0628\u0629
\u0627\u0644\u0625\u0636\u0627\u0641\u0627\u062A: ${modText}
\u0633\u0639\u0631 \u0627\u0644\u0648\u062D\u062F\u0629: ${priced.unitDistributorPrice} \u062C | \u0625\u062C\u0645\u0627\u0644\u064A \u0627\u0644\u0635\u0646\u0641: ${priced.lineTotalDistributorPrice} \u062C

\u0627\u062E\u062A\u0631 \u062A\u0639\u062F\u064A\u0644\u0627\u064B \u0633\u0631\u064A\u0639\u0627\u064B \u0645\u0646 \u0627\u0644\u0623\u0632\u0631\u0627\u0631 \u0628\u0627\u0644\u0623\u0633\u0641\u0644 \u0623\u0648 \u0627\u0643\u062A\u0628 \u0627\u0644\u0643\u0645\u064A\u0629 \u0627\u0644\u062C\u062F\u064A\u062F\u0629 \u0645\u0628\u0627\u0634\u0631\u0629 (\u0645\u062B\u0627\u0644: 60):`;
  const quickReplies = [
    { content_type: "text", title: "+10 \u0648\u062C\u0628\u0627\u062A", payload: "CART_DELTA:10" },
    ...item.quantity > 10 ? [{ content_type: "text", title: "-10 \u0648\u062C\u0628\u0627\u062A", payload: "CART_DELTA:-10" }] : [],
    { content_type: "text", title: "50 \u0648\u062C\u0628\u0629", payload: "CART_SET_QTY:50" },
    { content_type: "text", title: "\u062D\u0630\u0641 \u0627\u0644\u0635\u0646\u0641", payload: `CART_REMOVE:${idx}` },
    { content_type: "text", title: "\u0627\u0644\u0639\u0648\u062F\u0629 \u0644\u0644\u0633\u0644\u0629", payload: "VIEW_CART" }
  ];
  return { text, quickReplies };
}
function formatFinalSummaryMessage(session, summary) {
  const lines = summary.items.map((it, idx) => {
    const modText = it.orientalSweetLabel ? it.orientalSweetLabel : it.drinkLabel;
    return `${idx + 1}) ${!it.mealName || it.mealName === it.mealCode ? it.mealCode : `${it.mealCode} \u2014 ${it.mealName}`}
   \u0627\u0644\u0643\u0645\u064A\u0629: ${it.quantity} \u0648\u062C\u0628\u0629 | ${modText}
   \u0633\u0639\u0631 \u0627\u0644\u0648\u062D\u062F\u0629: ${it.unitDistributorPrice} \u062C | \u0627\u0644\u0625\u062C\u0645\u0627\u0644\u064A: ${it.lineTotalDistributorPrice} \u062C`;
  });
  return `\u{1F4CB} \u0645\u0644\u062E\u0635 \u0627\u0644\u062D\u062C\u0632 \u0627\u0644\u0646\u0647\u0627\u0626\u064A \u2014 ${CELEBRE_CONFIG.name}
\u26A0\uFE0F \u062A\u0646\u0628\u064A\u0647 \u0647\u0627\u0645: \u0644\u0627 \u0625\u0631\u062C\u0627\u0639 \u0644\u0644\u0637\u0644\u0628\u0627\u062A \u0628\u0639\u062F \u0627\u0644\u0627\u0633\u062A\u0644\u0627\u0645.
-------------------------------------
\u{1F464} \u0627\u0644\u0627\u0633\u0645: ${session.customerName}
\u{1F4F1} \u0627\u0644\u0645\u0648\u0628\u0627\u064A\u0644: ${session.customerPhone}
\u{1F389} \u0627\u0644\u0645\u0646\u0627\u0633\u0628\u0629: ${session.eventName}
\u{1F4C5} \u0627\u0644\u062A\u0627\u0631\u064A\u062E: ${session.eventDate}
\u23F0 \u0645\u0648\u0639\u062F \u0627\u0644\u062A\u0633\u0644\u064A\u0645: ${session.deliveryTime}
\u{1F4CD} \u0627\u0644\u0639\u0646\u0648\u0627\u0646: ${session.deliveryGovernorate} - ${session.deliveryAddress}
\u{1F4DD} \u0645\u0644\u0627\u062D\u0638\u0627\u062A: ${session.notes || "\u0644\u0627 \u064A\u0648\u062C\u062F"}
-------------------------------------
\u{1F37D}\uFE0F \u0627\u0644\u0648\u062C\u0628\u0627\u062A \u0627\u0644\u0645\u062E\u062A\u0627\u0631\u0629:
${lines.join("\n")}
-------------------------------------
\u{1F4E6} \u0625\u062C\u0645\u0627\u0644\u064A \u0627\u0644\u0628\u0648\u0643\u0633\u0627\u062A: ${summary.totalMealsCount} \u0648\u062C\u0628\u0629
\u{1F4B0} \u0627\u0644\u0625\u062C\u0645\u0627\u0644\u064A \u0627\u0644\u0646\u0647\u0627\u0626\u064A: ${summary.totalDistributorPrice} \u062C\u0646\u064A\u0647 \u0645\u0635\u0631\u064A

\u0647\u0644 \u062A\u0648\u0627\u0641\u0642 \u0639\u0644\u0649 \u062A\u0623\u0643\u064A\u062F \u0648\u062A\u0633\u062C\u064A\u0644 \u0647\u0630\u0627 \u0627\u0644\u062D\u062C\u0632\u061F
\u0627\u062E\u062A\u0631 \xAB\u062A\u0623\u0643\u064A\u062F \u0627\u0644\u062D\u062C\u0632\xBB \u0644\u0644\u062A\u0633\u062C\u064A\u0644 \u0627\u0644\u0646\u0647\u0627\u0626\u064A \u0623\u0648 \xAB\u062A\u0639\u062F\u064A\u0644 \u0627\u0644\u0633\u0644\u0629\xBB \u0644\u0644\u0631\u062C\u0648\u0639.`;
}
function hasRequiredDeliveryDetails(session) {
  return Boolean(
    session.customerName && session.customerPhone && session.eventName && session.eventDate && session.deliveryTime && session.deliveryGovernorate && session.deliveryAddress
  );
}
function promptNextMissingDetail(session) {
  if (!session.customerName) {
    return {
      step: "COLLECT_NAME",
      text: "\u{1F464} \u0627\u0644\u0627\u0633\u0645 \u0627\u0644\u0643\u0627\u0645\u0644:\n\u0645\u0646 \u0641\u0636\u0644\u0643 \u0623\u0631\u0633\u0644 \u0627\u0644\u0627\u0633\u0645 \u0627\u0644\u0643\u0627\u0645\u0644 \u0644\u0635\u0627\u062D\u0628 \u0627\u0644\u062D\u062C\u0632:",
      quickReplies: [{ content_type: "text", title: "\u0627\u0644\u0639\u0648\u062F\u0629 \u0644\u0644\u0633\u0644\u0629", payload: "VIEW_CART" }]
    };
  }
  if (!session.customerPhone) {
    return {
      step: "COLLECT_PHONE",
      text: "\u{1F4F1} \u0631\u0642\u0645 \u0627\u0644\u0645\u0648\u0628\u0627\u064A\u0644:\n\u0645\u0646 \u0641\u0636\u0644\u0643 \u0623\u0631\u0633\u0644 \u0631\u0642\u0645 \u0627\u0644\u0645\u0648\u0628\u0627\u064A\u0644 \u0627\u0644\u0645\u0635\u0631\u064A (11 \u0631\u0642\u0645 \u064A\u0628\u062F\u0623 \u0628\u0640 01):",
      quickReplies: [{ content_type: "text", title: "\u0627\u0644\u0639\u0648\u062F\u0629 \u0644\u0644\u0633\u0644\u0629", payload: "VIEW_CART" }]
    };
  }
  if (!session.eventName) {
    return {
      step: "COLLECT_EVENT_NAME",
      text: "\u{1F389} \u0646\u0648\u0639 \u0627\u0644\u0645\u0646\u0627\u0633\u0628\u0629:\n\u0645\u0627 \u0647\u0648 \u0646\u0648\u0639 \u0627\u0644\u0645\u0646\u0627\u0633\u0628\u0629\u061F \u064A\u0645\u0643\u0646\u0643 \u0627\u0644\u0627\u062E\u062A\u064A\u0627\u0631 \u0628\u0627\u0644\u0623\u0633\u0641\u0644 \u0623\u0648 \u0643\u062A\u0627\u0628\u0629 \u0627\u0633\u0645 \u0627\u0644\u0645\u0646\u0627\u0633\u0628\u0629:",
      quickReplies: [
        { content_type: "text", title: "\u062D\u0641\u0644 \u0632\u0641\u0627\u0641", payload: "EVENT:\u062D\u0641\u0644 \u0632\u0641\u0627\u0641" },
        { content_type: "text", title: "\u0645\u0624\u062A\u0645\u0631 / \u0634\u0631\u0643\u0629", payload: "EVENT:\u0645\u0624\u062A\u0645\u0631 / \u0634\u0631\u0643\u0629" },
        { content_type: "text", title: "\u0639\u064A\u062F \u0645\u064A\u0644\u0627\u062F", payload: "EVENT:\u0639\u064A\u062F \u0645\u064A\u0644\u0627\u062F" },
        { content_type: "text", title: "\u0639\u0632\u0648\u0645\u0629 / \u0625\u0641\u0637\u0627\u0631", payload: "EVENT:\u0639\u0632\u0648\u0645\u0629 / \u0625\u0641\u0637\u0627\u0631" },
        { content_type: "text", title: "\u0627\u0644\u0639\u0648\u062F\u0629 \u0644\u0644\u0633\u0644\u0629", payload: "VIEW_CART" }
      ]
    };
  }
  if (!session.eventDate) {
    return {
      step: "COLLECT_EVENT_DATE",
      text: "\u{1F4C5} \u062A\u0627\u0631\u064A\u062E \u0627\u0644\u0645\u0646\u0627\u0633\u0628\u0629:\n\u0645\u0646 \u0641\u0636\u0644\u0643 \u062D\u062F\u062F \u062A\u0627\u0631\u064A\u062E \u0627\u0644\u0645\u0646\u0627\u0633\u0628\u0629 \u0628\u0648\u0636\u0648\u062D \u0628\u0635\u064A\u063A\u0629 YYYY-MM-DD \u0623\u0648 DD/MM/YYYY (\u0645\u062B\u0627\u0644: 2026-12-25):",
      quickReplies: [{ content_type: "text", title: "\u0627\u0644\u0639\u0648\u062F\u0629 \u0644\u0644\u0633\u0644\u0629", payload: "VIEW_CART" }]
    };
  }
  if (!session.deliveryTime) {
    return {
      step: "COLLECT_DELIVERY_TIME",
      text: "\u23F0 \u0645\u0648\u0639\u062F \u0627\u0644\u062A\u0633\u0644\u064A\u0645:\n\u0645\u0646 \u0641\u0636\u0644\u0643 \u062D\u062F\u062F \u0633\u0627\u0639\u0629 \u0627\u0644\u062A\u0633\u0644\u064A\u0645 \u0627\u0644\u0645\u0637\u0644\u0648\u0628\u0629 \u0628\u0648\u0636\u0648\u062D (\u0645\u062B\u0627\u0644: 14:00 \u0623\u0648 2 \u0638\u0647\u0631\u0627\u064B):",
      quickReplies: [
        { content_type: "text", title: "12:00 \u0638\u0647\u0631\u0627\u064B", payload: "12:00 \u0638\u0647\u0631\u0627\u064B" },
        { content_type: "text", title: "2:00 \u0638\u0647\u0631\u0627\u064B", payload: "2:00 \u0638\u0647\u0631\u0627\u064B" },
        { content_type: "text", title: "5:00 \u0639\u0635\u0631\u0627\u064B", payload: "5:00 \u0639\u0635\u0631\u0627\u064B" },
        { content_type: "text", title: "8:00 \u0645\u0633\u0627\u0621\u064B", payload: "8:00 \u0645\u0633\u0627\u0621\u064B" },
        { content_type: "text", title: "\u0627\u0644\u0639\u0648\u062F\u0629 \u0644\u0644\u0633\u0644\u0629", payload: "VIEW_CART" }
      ]
    };
  }
  if (!session.deliveryGovernorate) {
    return {
      step: "COLLECT_GOVERNORATE",
      text: "\u{1F4CD} \u0627\u0644\u0645\u062D\u0627\u0641\u0638\u0629:\n\u0641\u064A \u0623\u064A \u0645\u062D\u0627\u0641\u0638\u0629 \u0633\u064A\u062A\u0645 \u0627\u0644\u062A\u0633\u0644\u064A\u0645\u061F",
      quickReplies: [
        { content_type: "text", title: "\u0627\u0644\u0642\u0627\u0647\u0631\u0629", payload: "GOV:\u0627\u0644\u0642\u0627\u0647\u0631\u0629" },
        { content_type: "text", title: "\u0627\u0644\u062C\u064A\u0632\u0629", payload: "GOV:\u0627\u0644\u062C\u064A\u0632\u0629" },
        { content_type: "text", title: "\u0627\u0644\u0642\u0644\u064A\u0648\u0628\u064A\u0629", payload: "GOV:\u0627\u0644\u0642\u0644\u064A\u0648\u0628\u064A\u0629" },
        { content_type: "text", title: "\u0627\u0644\u0625\u0633\u0643\u0646\u062F\u0631\u064A\u0629", payload: "GOV:\u0627\u0644\u0625\u0633\u0643\u0646\u062F\u0631\u064A\u0629" },
        { content_type: "text", title: "\u0627\u0644\u0639\u0648\u062F\u0629 \u0644\u0644\u0633\u0644\u0629", payload: "VIEW_CART" }
      ]
    };
  }
  if (!session.deliveryAddress) {
    return {
      step: "COLLECT_ADDRESS",
      text: "\u{1F3E0} \u0639\u0646\u0648\u0627\u0646 \u0627\u0644\u062A\u0633\u0644\u064A\u0645:\n\u0645\u0646 \u0641\u0636\u0644\u0643 \u0627\u0643\u062A\u0628 \u0639\u0646\u0648\u0627\u0646 \u0627\u0644\u062A\u0633\u0644\u064A\u0645 \u0627\u0644\u062A\u0641\u0635\u064A\u0644\u064A:",
      quickReplies: [{ content_type: "text", title: "\u0627\u0644\u0639\u0648\u062F\u0629 \u0644\u0644\u0633\u0644\u0629", payload: "VIEW_CART" }]
    };
  }
  return {
    step: "COLLECT_NOTES",
    text: "\u{1F4DD} \u0645\u0644\u0627\u062D\u0638\u0627\u062A \u0625\u0636\u0627\u0641\u064A\u0629:\n\u0647\u0644 \u062A\u0648\u062C\u062F \u0623\u064A \u0645\u0644\u0627\u062D\u0638\u0627\u062A \u0625\u0636\u0627\u0641\u064A\u0629 \u0644\u0644\u062D\u062C\u0632\u061F (\u0623\u0648 \u0627\u062E\u062A\u0631 \u062A\u062E\u0637\u064A)",
    quickReplies: [
      ...session.notes ? [{ content_type: "text", title: "\u0627\u0644\u0625\u0628\u0642\u0627\u0621 \u0639\u0644\u0649 \u0627\u0644\u062D\u0627\u0644\u064A", payload: "KEEP_NOTES" }] : [],
      { content_type: "text", title: "\u0644\u0627 \u064A\u0648\u062C\u062F / \u062A\u062E\u0637\u064A", payload: "SKIP_NOTES" },
      { content_type: "text", title: "\u0627\u0644\u0639\u0648\u062F\u0629 \u0644\u0644\u0633\u0644\u0629", payload: "VIEW_CART" }
    ]
  };
}
var BOOKING_STATUS_CUSTOMER_MAP = {
  INITIAL: {
    icon: "\u{1F4DD}",
    title: "\u062D\u062C\u0632 \u0645\u0628\u062F\u0626\u064A",
    detail: "\u062A\u0645 \u0627\u0633\u062A\u0644\u0627\u0645 \u0637\u0644\u0628\u0643 \u0648\u062A\u0633\u062C\u064A\u0644\u0647 \u0628\u0646\u062C\u0627\u062D \u0641\u064A \u0627\u0644\u0646\u0638\u0627\u0645."
  },
  PENDING_CONFIRMATION: {
    icon: "\u23F3",
    title: "\u0642\u064A\u062F \u0627\u0644\u0645\u0631\u0627\u062C\u0639\u0629 \u0648\u0627\u0644\u062A\u0623\u0643\u064A\u062F",
    detail: "\u0641\u0631\u064A\u0642\u0646\u0627 \u064A\u0631\u0627\u062C\u0639 \u062A\u0641\u0627\u0635\u064A\u0644 \u0648\u0645\u0648\u0639\u062F \u0627\u0644\u062D\u062C\u0632 \u0644\u0644\u062A\u0623\u0643\u064A\u062F \u0627\u0644\u0646\u0647\u0627\u0626\u064A \u0645\u0639\u0643."
  },
  CONFIRMED: {
    icon: "\u2705",
    title: "\u062D\u062C\u0632 \u0645\u0624\u0643\u062F",
    detail: "\u062A\u0645 \u0627\u0639\u062A\u0645\u0627\u062F \u0648\u062A\u0623\u0643\u064A\u062F \u062D\u062C\u0632\u0643 \u0628\u0627\u0644\u0643\u0627\u0645\u0644 \u0648\u0641\u0642 \u0627\u0644\u062A\u0641\u0627\u0635\u064A\u0644 \u0627\u0644\u0645\u0633\u062C\u0644\u0629."
  },
  IN_PRODUCTION: {
    icon: "\u{1F468}\u200D\u{1F373}",
    title: "\u062C\u0627\u0631\u064A \u0627\u0644\u062A\u062C\u0647\u064A\u0632 \u0648\u0627\u0644\u062A\u0639\u0628\u0626\u0629",
    detail: "\u064A\u062A\u0645 \u062D\u0627\u0644\u064A\u0627\u064B \u062A\u062D\u0636\u064A\u0631 \u0627\u0644\u0648\u062C\u0628\u0627\u062A \u0648\u062A\u0639\u0628\u0626\u062A\u0647\u0627 \u0641\u064A \u0627\u0644\u0639\u0644\u0628\u0629 \u0627\u0644\u0628\u064A\u0636\u0627\u0621 \u0627\u0644\u0631\u0633\u0645\u064A\u0629."
  },
  READY_FOR_DELIVERY: {
    icon: "\u{1F4E6}",
    title: "\u062C\u0627\u0647\u0632 \u0644\u0644\u062A\u0633\u0644\u064A\u0645",
    detail: "\u062A\u0645 \u062A\u062C\u0647\u064A\u0632 \u0637\u0644\u0628\u0643 \u0628\u0627\u0644\u0643\u0627\u0645\u0644 \u0648\u0628\u0627\u0646\u062A\u0638\u0627\u0631 \u0627\u0644\u062A\u0633\u0644\u064A\u0645 \u0641\u064A \u0627\u0644\u0645\u0648\u0639\u062F \u0627\u0644\u0645\u062D\u062F\u062F."
  },
  DELIVERED: {
    icon: "\u{1F389}",
    title: "\u062A\u0645 \u0627\u0644\u062A\u0633\u0644\u064A\u0645",
    detail: "\u062A\u0645 \u062A\u0633\u0644\u064A\u0645 \u0627\u0644\u0637\u0644\u0628 \u0628\u0646\u062C\u0627\u062D. \u0646\u062A\u0645\u0646\u0649 \u0644\u0643 \u0645\u0646\u0627\u0633\u0628\u0629 \u0633\u0639\u064A\u062F\u0629!"
  },
  CANCELLED: {
    icon: "\u274C",
    title: "\u062D\u062C\u0632 \u0645\u0644\u063A\u064A",
    detail: "\u062A\u0645 \u0625\u0644\u063A\u0627\u0621 \u0647\u0630\u0627 \u0627\u0644\u062D\u062C\u0632. \u064A\u0645\u0643\u0646\u0643 \u0628\u062F\u0621 \u062D\u062C\u0632 \u062C\u062F\u064A\u062F \u0623\u0648 \u0627\u0644\u062A\u0648\u0627\u0635\u0644 \u0645\u0639\u0646\u0627 \u0644\u0623\u064A \u0627\u0633\u062A\u0641\u0633\u0627\u0631."
  }
};
function buildBudgetedTemplateText(headerLine, coreLines, locationLabel, fixedFooter) {
  const safeLocPrefix = "\u{1F4CD} \u0627\u0644\u0645\u0643\u0627\u0646: ";
  const overhead = headerLine.length + coreLines.length + fixedFooter.length + safeLocPrefix.length + 6;
  const maxLocationLen = Math.max(20, 635 - overhead);
  const cleanLocation = (locationLabel || "\u0633\u064A\u062A\u0645 \u0627\u0644\u062A\u0646\u0633\u064A\u0642").trim();
  const truncatedLocation = cleanLocation.length > maxLocationLen ? `${cleanLocation.slice(0, Math.max(0, maxLocationLen - 3)).trim()}...` : cleanLocation;
  return `${headerLine}
${coreLines}
${safeLocPrefix}${truncatedLocation}
${fixedFooter}`.slice(
    0,
    640
  );
}
function buildBookingConfirmationReply(params) {
  const trackUrl = `${SITE_URL}/track?code=${params.bookingCode}&verify=${params.securityCode || ""}`;
  const mealsCountText = typeof params.totalMealsCount === "number" && params.totalMealsCount > 0 ? `${params.totalMealsCount} \u0648\u062C\u0628\u0629` : "\u0645\u0633\u062C\u0644 \u0628\u0627\u0644\u062D\u062C\u0632";
  const totalPriceText = typeof params.totalDistributorPrice === "number" ? `${params.totalDistributorPrice} \u062C\u0646\u064A\u0647 \u0645\u0635\u0631\u064A` : "\u0648\u0641\u0642 \u0645\u0644\u062E\u0635 \u0627\u0644\u062D\u062C\u0632";
  const scheduleText = [params.eventDate, params.deliveryTime].filter(Boolean).join(" \u2022 ") || "\u0648\u0641\u0642 \u0627\u0644\u0645\u0648\u0639\u062F \u0627\u0644\u0645\u0633\u062C\u0644";
  const locationText = (params.deliveryAddress || "").trim() || "\u0648\u0641\u0642 \u0627\u0644\u0639\u0646\u0648\u0627\u0646 \u0627\u0644\u0645\u0633\u062C\u0644";
  const titleBanner = params.isAlreadyRecorded ? `\u2705 \u062A\u0645 \u062A\u0633\u062C\u064A\u0644 \u062D\u062C\u0632\u0643 \u0628\u0627\u0644\u0641\u0639\u0644 \u2014 ${CELEBRE_CONFIG.name}` : `\u2728 \u062A\u0645 \u062A\u0623\u0643\u064A\u062F \u062D\u062C\u0632\u0643 \u0628\u0646\u062C\u0627\u062D \u2014 ${CELEBRE_CONFIG.name}`;
  const text = `${titleBanner}
\xAB${CELEBRE_CONFIG.tagline}\xBB
-------------------------------------
\u{1F4CC} \u0631\u0642\u0645 \u0627\u0644\u062D\u062C\u0632: ${params.bookingCode}
\u{1F510} \u0631\u0645\u0632 \u0627\u0644\u062A\u062D\u0642\u0642: ${params.securityCode}
\u{1F37D}\uFE0F \u0639\u062F\u062F \u0627\u0644\u0648\u062C\u0628\u0627\u062A: ${mealsCountText}
\u{1F4B0} \u0627\u0644\u0625\u062C\u0645\u0627\u0644\u064A \u0627\u0644\u0646\u0647\u0627\u0626\u064A: ${totalPriceText}
\u{1F4C5} \u0645\u0648\u0639\u062F \u0627\u0644\u062A\u0633\u0644\u064A\u0645: ${scheduleText}
\u{1F4CD} \u0645\u0643\u0627\u0646 \u0627\u0644\u062A\u0633\u0644\u064A\u0645: ${locationText}
\u{1F517} \u0631\u0627\u0628\u0637 \u0645\u062A\u0627\u0628\u0639\u0629 \u0627\u0644\u062D\u062C\u0632 \u0627\u0644\u0631\u0633\u0645\u064A:
${trackUrl}
-------------------------------------
\u{1F4DE} \u0627\u0644\u062E\u0637 \u0627\u0644\u0633\u0627\u062E\u0646: ${CELEBRE_CONFIG.hotline}
\u064A\u0645\u0643\u0646\u0643 \u0645\u062A\u0627\u0628\u0639\u0629 \u062D\u0627\u0644\u0629 \u062D\u062C\u0632\u0643 \u0645\u0628\u0627\u0634\u0631\u0629 \u0623\u0648 \u0628\u062F\u0621 \u0637\u0644\u0628 \u062C\u062F\u064A\u062F \u0645\u0646 \u0627\u0644\u0623\u0632\u0631\u0627\u0631 \u0623\u062F\u0646\u0627\u0647:`;
  const templateHeader = params.isAlreadyRecorded ? `\u2705 \u062D\u062C\u0632 \u0645\u0633\u062C\u0644 \u0628\u0627\u0644\u0641\u0639\u0644 \u2014 ${CELEBRE_CONFIG.name}` : `\u2728 \u062A\u0645 \u062A\u0623\u0643\u064A\u062F \u0627\u0644\u062D\u062C\u0632 \u2014 ${CELEBRE_CONFIG.name}`;
  const templateCore = `\u{1F4CC} \u0627\u0644\u062D\u062C\u0632: ${params.bookingCode} | \u{1F510} \u0627\u0644\u062A\u062D\u0642\u0642: ${params.securityCode}
\u{1F37D}\uFE0F \u0627\u0644\u0639\u062F\u062F: ${mealsCountText} | \u{1F4B0} \u0627\u0644\u0625\u062C\u0645\u0627\u0644\u064A: ${totalPriceText}
\u{1F4C5} \u0627\u0644\u062A\u0633\u0644\u064A\u0645: ${scheduleText}`;
  const templateFooter = `\u{1F517} \u0627\u0644\u0645\u062A\u0627\u0628\u0639\u0629: ${trackUrl}`;
  const attachment = {
    type: "template",
    payload: {
      template_type: "button",
      text: buildBudgetedTemplateText(templateHeader, templateCore, locationText, templateFooter),
      buttons: [
        {
          type: "postback",
          title: "\u0645\u062A\u0627\u0628\u0639\u0629 \u0627\u0644\u062D\u062C\u0632",
          payload: `TRACK_BOOKING:${params.bookingCode}`
        },
        {
          type: "postback",
          title: "\u0628\u062F\u0621 \u062D\u062C\u0632 \u062C\u062F\u064A\u062F",
          payload: "START_BOOKING"
        },
        {
          type: "postback",
          title: "\u0627\u0644\u0642\u0627\u0626\u0645\u0629 \u0627\u0644\u0631\u0626\u064A\u0633\u064A\u0629",
          payload: "BACK_TO_CATEGORIES"
        }
      ]
    }
  };
  const quickReplies = [
    {
      content_type: "text",
      title: "\u0645\u062A\u0627\u0628\u0639\u0629 \u0627\u0644\u062D\u062C\u0632",
      payload: `TRACK_BOOKING:${params.bookingCode}`
    },
    { content_type: "text", title: "\u0628\u062F\u0621 \u062D\u062C\u0632 \u062C\u062F\u064A\u062F", payload: "START_BOOKING" },
    { content_type: "text", title: "\u0627\u0644\u0642\u0627\u0626\u0645\u0629 \u0627\u0644\u0631\u0626\u064A\u0633\u064A\u0629", payload: "BACK_TO_CATEGORIES" }
  ];
  return { text, attachment, quickReplies };
}
function buildBookingTrackingStatusReply(booking) {
  const statusMeta = BOOKING_STATUS_CUSTOMER_MAP[booking.status] || BOOKING_STATUS_CUSTOMER_MAP.INITIAL;
  const officialTrackUrl = `${SITE_URL}/track?code=${booking.bookingCode}&verify=${booking.securityCode || ""}`;
  const scheduleText = [booking.eventDate, booking.deliveryTime].filter(Boolean).join(" \u2022 ");
  const locationText = [booking.deliveryGovernorate, booking.deliveryAddress].filter(Boolean).join(" - ");
  const text = `\u{1F4E6} \u0645\u062A\u0627\u0628\u0639\u0629 \u062D\u0627\u0644\u0629 \u0627\u0644\u062D\u062C\u0632 \u2014 ${CELEBRE_CONFIG.name}
-------------------------------------
\u{1F4CC} \u0631\u0642\u0645 \u0627\u0644\u062D\u062C\u0632: ${booking.bookingCode}
${statusMeta.icon} \u0627\u0644\u062D\u0627\u0644\u0629 \u0627\u0644\u062D\u0627\u0644\u064A\u0629: ${statusMeta.title}
${statusMeta.detail}
-------------------------------------
\u{1F37D}\uFE0F \u0639\u062F\u062F \u0627\u0644\u0648\u062C\u0628\u0627\u062A: ${booking.totalMealsCount} \u0648\u062C\u0628\u0629
\u{1F4B0} \u0627\u0644\u0625\u062C\u0645\u0627\u0644\u064A \u0627\u0644\u0646\u0647\u0627\u0626\u064A: ${booking.totalDistributorPrice} \u062C\u0646\u064A\u0647 \u0645\u0635\u0631\u064A
\u{1F4B3} \u0627\u0644\u0645\u062F\u0641\u0648\u0639: ${booking.paidAmount} \u062C | \u0627\u0644\u0645\u062A\u0628\u0642\u064A: ${booking.remainingAmount} \u062C
\u{1F4C5} \u0645\u0648\u0639\u062F \u0627\u0644\u062A\u0633\u0644\u064A\u0645: ${scheduleText}
\u{1F4CD} \u0645\u0643\u0627\u0646 \u0627\u0644\u062A\u0633\u0644\u064A\u0645: ${locationText}
\u{1F517} \u0631\u0627\u0628\u0637 \u0627\u0644\u0645\u062A\u0627\u0628\u0639\u0629 \u0627\u0644\u0631\u0633\u0645\u064A:
${officialTrackUrl}`;
  const templateHeader = `\u{1F4E6} \u062D\u0627\u0644\u0629 \u0627\u0644\u062D\u062C\u0632 ${booking.bookingCode} \u2014 ${CELEBRE_CONFIG.name}`;
  const templateCore = `${statusMeta.icon} \u0627\u0644\u062D\u0627\u0644\u0629: ${statusMeta.title}
${statusMeta.detail}
\u{1F37D}\uFE0F \u0627\u0644\u0639\u062F\u062F: ${booking.totalMealsCount} \u0648\u062C\u0628\u0629 | \u{1F4B0} \u0627\u0644\u0625\u062C\u0645\u0627\u0644\u064A: ${booking.totalDistributorPrice} \u062C
\u{1F4C5} \u0627\u0644\u062A\u0633\u0644\u064A\u0645: ${scheduleText}`;
  const templateFooter = `\u{1F517} \u0627\u0644\u0645\u062A\u0627\u0628\u0639\u0629: ${officialTrackUrl}`;
  const attachment = {
    type: "template",
    payload: {
      template_type: "button",
      text: buildBudgetedTemplateText(templateHeader, templateCore, locationText, templateFooter),
      buttons: [
        {
          type: "web_url",
          title: "\u0639\u0631\u0636 \u0628\u0627\u0644\u0645\u0648\u0642\u0639 \u0627\u0644\u0631\u0633\u0645\u064A",
          url: officialTrackUrl
        },
        {
          type: "postback",
          title: "\u0628\u062F\u0621 \u062D\u062C\u0632 \u062C\u062F\u064A\u062F",
          payload: "START_BOOKING"
        },
        {
          type: "postback",
          title: "\u0627\u0644\u0642\u0627\u0626\u0645\u0629 \u0627\u0644\u0631\u0626\u064A\u0633\u064A\u0629",
          payload: "BACK_TO_CATEGORIES"
        }
      ]
    }
  };
  const quickReplies = [
    { content_type: "text", title: "\u0645\u062A\u0627\u0628\u0639\u0629 \u062D\u062C\u0632 \u0622\u062E\u0631", payload: "TRACK_ANOTHER_BOOKING" },
    { content_type: "text", title: "\u0628\u062F\u0621 \u062D\u062C\u0632 \u062C\u062F\u064A\u062F", payload: "START_BOOKING" },
    { content_type: "text", title: "\u0627\u0644\u0642\u0627\u0626\u0645\u0629 \u0627\u0644\u0631\u0626\u064A\u0633\u064A\u0629", payload: "BACK_TO_CATEGORIES" }
  ];
  return { text, attachment, quickReplies };
}
function buildSessionExpiredReply() {
  const text = `\u23F3 \u0627\u0646\u062A\u0647\u062A \u0635\u0644\u0627\u062D\u064A\u0629 \u062C\u0644\u0633\u0629 \u0627\u0644\u062D\u062C\u0632 \u0627\u0644\u0633\u0627\u0628\u0642\u0629 \u0644\u0639\u062F\u0645 \u0627\u0644\u0646\u0634\u0627\u0637 \u0623\u0648 \u0627\u0646\u062A\u0647\u0627\u0621 \u0627\u0644\u062C\u0644\u0633\u0629.
\u0644\u062D\u0631\u0635\u0646\u0627 \u0639\u0644\u0649 \u062F\u0642\u0629 \u0627\u0644\u0623\u0633\u0639\u0627\u0631 \u0648\u062A\u0648\u0627\u0641\u0631 \u0627\u0644\u0645\u0648\u0627\u0639\u064A\u062F\u060C \u064A\u0645\u0643\u0646\u0643 \u0628\u062F\u0621 \u062D\u062C\u0632 \u062C\u062F\u064A\u062F \u0623\u0648 \u0627\u0644\u0639\u0648\u062F\u0629 \u0644\u0644\u0642\u0627\u0626\u0645\u0629 \u0627\u0644\u0631\u0626\u064A\u0633\u064A\u0629 \u0645\u0646 \u0627\u0644\u0623\u0632\u0631\u0627\u0631 \u0623\u062F\u0646\u0627\u0647:`;
  const attachment = {
    type: "template",
    payload: {
      template_type: "button",
      text: text.slice(0, 640),
      buttons: [
        { type: "postback", title: "\u0628\u062F\u0621 \u062D\u062C\u0632 \u062C\u062F\u064A\u062F", payload: "START_BOOKING" },
        { type: "postback", title: "\u0627\u0644\u0642\u0627\u0626\u0645\u0629 \u0627\u0644\u0631\u0626\u064A\u0633\u064A\u0629", payload: "BACK_TO_CATEGORIES" },
        { type: "postback", title: "\u0645\u062A\u0627\u0628\u0639\u0629 \u0627\u0644\u062D\u062C\u0632", payload: "TRACK_BOOKING" }
      ]
    }
  };
  const quickReplies = [
    { content_type: "text", title: "\u0628\u062F\u0621 \u062D\u062C\u0632 \u062C\u062F\u064A\u062F", payload: "START_BOOKING" },
    { content_type: "text", title: "\u0627\u0644\u0642\u0627\u0626\u0645\u0629 \u0627\u0644\u0631\u0626\u064A\u0633\u064A\u0629", payload: "BACK_TO_CATEGORIES" },
    { content_type: "text", title: "\u0645\u062A\u0627\u0628\u0639\u0629 \u0627\u0644\u062D\u062C\u0632", payload: "TRACK_BOOKING" }
  ];
  return { text, attachment, quickReplies };
}
function buildTemporarySystemErrorReply(customDetail) {
  const detailLine = customDetail || "\u064A\u0631\u062C\u0649 \u0627\u0644\u0645\u062D\u0627\u0648\u0644\u0629 \u0645\u0631\u0629 \u0623\u062E\u0631\u0649 \u0628\u0639\u062F \u0642\u0644\u064A\u0644 \u0623\u0648 \u0627\u0644\u062A\u0648\u0627\u0635\u0644 \u0645\u0639\u0646\u0627 \u0645\u0628\u0627\u0634\u0631\u0629 \u0639\u0628\u0631 \u0627\u0644\u062E\u0637 \u0627\u0644\u0633\u0627\u062E\u0646.";
  const text = `\u26A0\uFE0F \u0639\u0630\u0631\u064B\u0627\u060C \u062A\u0639\u0630\u0631 \u062A\u0646\u0641\u064A\u0630 \u0627\u0644\u0637\u0644\u0628 \u0645\u0624\u0642\u062A\u064B\u0627 \u0628\u0633\u0628\u0628 \u0645\u0634\u0643\u0644\u0629 \u062A\u0642\u0646\u064A\u0629 \u0641\u064A \u0627\u0644\u0646\u0638\u0627\u0645.
${detailLine}
\u{1F4DE} \u0627\u0644\u062E\u0637 \u0627\u0644\u0633\u0627\u062E\u0646: ${CELEBRE_CONFIG.hotline}`;
  const attachment = {
    type: "template",
    payload: {
      template_type: "button",
      text: text.slice(0, 640),
      buttons: [
        { type: "postback", title: "\u0627\u0644\u0642\u0627\u0626\u0645\u0629 \u0627\u0644\u0631\u0626\u064A\u0633\u064A\u0629", payload: "BACK_TO_CATEGORIES" },
        { type: "postback", title: "\u0628\u062F\u0621 \u062D\u062C\u0632 \u062C\u062F\u064A\u062F", payload: "START_BOOKING" },
        { type: "postback", title: "\u0645\u062A\u0627\u0628\u0639\u0629 \u0627\u0644\u062D\u062C\u0632", payload: "TRACK_BOOKING" }
      ]
    }
  };
  const quickReplies = [
    { content_type: "text", title: "\u0628\u062F\u0621 \u062D\u062C\u0632 \u062C\u062F\u064A\u062F", payload: "START_BOOKING" },
    { content_type: "text", title: "\u0627\u0644\u0642\u0627\u0626\u0645\u0629 \u0627\u0644\u0631\u0626\u064A\u0633\u064A\u0629", payload: "BACK_TO_CATEGORIES" },
    { content_type: "text", title: "\u0645\u062A\u0627\u0628\u0639\u0629 \u0627\u0644\u062D\u062C\u0632", payload: "TRACK_BOOKING" }
  ];
  return { text, attachment, quickReplies };
}
function normalizeTrackingCodeCandidate(raw) {
  const cleaned = normalizeArabicDigits(raw).trim().toUpperCase();
  if (!cleaned) return null;
  const fullCode = cleaned.match(/CLB-\d{4}-[A-Z0-9]{3,8}/i);
  if (fullCode) return fullCode[0].toUpperCase();
  const alnum = cleaned.replace(/[^A-Z0-9-]/g, "");
  if (alnum.length < 4) return null;
  return alnum;
}
async function processMessengerEvent(event, deps) {
  const psid = (event.psid || "").trim();
  const eventKey = (event.eventKey || "").trim();
  const createBookingFn = deps?.createBooking || ((input) => db.createBooking(input));
  const getMealsFn = deps?.getMeals || ((includeInactive) => db.getMeals(includeInactive));
  const findByIdempotencyFn = deps?.findBookingByIdempotencyKey || ((key) => db.findBookingByIdempotencyKey(key));
  const trackBookingFn = deps?.trackBooking || ((code, verify) => db.trackBooking(code, verify));
  if (!psid) {
    return {
      handled: false,
      psid: "",
      step: "IDLE",
      threadOwner: "AGENT",
      action: "IGNORED",
      replySent: null
    };
  }
  const alreadyProcessed = eventKey ? await messengerSessionStore.getProcessedEventAsync(eventKey, psid) : null;
  if (alreadyProcessed) {
    const existingSession = await messengerSessionStore.getSessionAsync(psid);
    return {
      handled: true,
      psid,
      step: existingSession.step,
      threadOwner: resolveSessionThreadOwner(existingSession),
      action: "DUPLICATE_PREVENTED",
      bookingId: alreadyProcessed.bookingId,
      bookingCode: alreadyProcessed.bookingCode,
      source: alreadyProcessed.bookingCode ? "Facebook Messenger" : void 0,
      totalDistributorPrice: alreadyProcessed.totalDistributorPrice,
      replySent: null
    };
  }
  return runSerializedByPsid(psid, async () => {
    const psidLock = await messengerSessionStore.acquirePsidLockAsync(psid);
    if (!psidLock.acquired) {
      const existingSession = await messengerSessionStore.getSessionAsync(psid);
      return {
        handled: true,
        psid,
        step: existingSession.step,
        threadOwner: resolveSessionThreadOwner(existingSession),
        action: "DUPLICATE_PREVENTED",
        replySent: null
      };
    }
    let eventClaimed = false;
    try {
      if (eventKey) {
        const claim = await messengerSessionStore.tryAcquireEventClaimAsync(psid, eventKey);
        if (!claim.acquired) {
          const existingSession = await messengerSessionStore.getSessionAsync(psid);
          return {
            handled: true,
            psid,
            step: existingSession.step,
            threadOwner: resolveSessionThreadOwner(existingSession),
            action: "DUPLICATE_PREVENTED",
            bookingId: claim.existing?.bookingId,
            bookingCode: claim.existing?.bookingCode,
            source: claim.existing?.bookingCode ? "Facebook Messenger" : void 0,
            totalDistributorPrice: claim.existing?.totalDistributorPrice,
            replySent: null
          };
        }
        eventClaimed = true;
      }
      let session = await messengerSessionStore.getSessionAsync(psid);
      const channel = event.channel === "standby" ? "standby" : "messaging";
      const rawText = (event.text || "").trim();
      const rawPayload = (event.payload || "").trim();
      const command = rawPayload || rawText;
      const lowerCmd = command.toLowerCase();
      const currentOwner = resolveSessionThreadOwner(session);
      const bookingIntent = isExplicitBookingIntent(command, rawPayload);
      if (channel === "standby") {
        if (!bookingIntent && currentOwner !== "BOOKING_FLOW") {
          if (eventKey) {
            await messengerSessionStore.markEventProcessedAsync({
              eventKey,
              psid,
              processedAt: (/* @__PURE__ */ new Date()).toISOString()
            });
          }
          return {
            handled: true,
            psid,
            step: session.step,
            threadOwner: "AGENT",
            action: "STANDBY_IGNORED",
            replySent: null
          };
        }
        const handover = await takeThreadControl(psid, "booking_flow_started");
        if (!handover.ok && (handover.permissionDenied || handover.notSupported)) {
          console.warn(
            `[Messenger Flow] take_thread_control refused on standby (${handover.reason || "denied"}); avoiding competing reply.`
          );
          if (eventKey) {
            await messengerSessionStore.markEventProcessedAsync({
              eventKey,
              psid,
              processedAt: (/* @__PURE__ */ new Date()).toISOString()
            });
          }
          return {
            handled: false,
            psid,
            step: session.step,
            threadOwner: "AGENT",
            action: "STANDBY_HANDOVER_DENIED",
            replySent: null
          };
        }
        session.threadOwner = "BOOKING_FLOW";
        session = await messengerSessionStore.saveSessionAsync(session, { preserveUpdatedAt: true });
      } else if ((session.step === "IDLE" || session.step === "CONFIRMED") && !bookingIntent && !(session.step === "CONFIRMED" && (rawPayload === "CONFIRM_BOOKING" || /^(تأكيد الحجز|تاكيد الحجز)$/i.test(command)))) {
        session.threadOwner = "AGENT";
        await messengerSessionStore.saveSessionAsync(session, { preserveUpdatedAt: true });
        if (eventKey) {
          await messengerSessionStore.markEventProcessedAsync({
            eventKey,
            psid,
            processedAt: (/* @__PURE__ */ new Date()).toISOString()
          });
        }
        await passThreadControl(psid, { metadata: "general_inquiry_to_agent" });
        return {
          handled: true,
          psid,
          step: session.step,
          threadOwner: "AGENT",
          action: "HANDED_TO_AGENT",
          replySent: null
        };
      }
      if (session.threadOwner !== "BOOKING_FLOW") {
        session.threadOwner = "BOOKING_FLOW";
        session = await messengerSessionStore.saveSessionAsync(session, { preserveUpdatedAt: true });
      }
      let lastDeliveryFailed = false;
      const dispatchReply = async (text, quickReplies, markProcessed = true, attachment) => {
        const msg = {
          psid,
          text,
          ...attachment ? { attachment } : {},
          quickReplies
        };
        try {
          const sendResult = await sendMessengerMessage(msg);
          if (sendResult && sendResult.sent === false && !sendResult.skipped) {
            lastDeliveryFailed = true;
          }
        } catch (sendErr) {
          lastDeliveryFailed = true;
          console.warn("[Messenger Flow] Outbound send threw error:", sendErr?.message || sendErr);
        }
        if (markProcessed && eventKey) {
          await messengerSessionStore.markEventProcessedAsync({
            eventKey,
            psid,
            bookingId: session.confirmedBookingId,
            bookingCode: session.confirmedBookingCode,
            securityCode: session.confirmedSecurityCode,
            totalDistributorPrice: session.confirmedTotalDistributorPrice,
            processedAt: (/* @__PURE__ */ new Date()).toISOString()
          });
        }
        return msg;
      };
      const flowResult = await (async () => {
        const sessionAgeExpired = isSessionExpired(session);
        const staleIdleOrConfirmedClick = (session.step === "IDLE" || session.step === "CONFIRMED") && isStaleDraftAction(command, rawPayload);
        const isFreshStartOrTrack = command === "GET_STARTED" || command === "START_BOOKING" || command === "ORDER_NOW" || command === "INSTANT_ORDER" || command === "BACK_TO_CATEGORIES" || command === "TRACK_BOOKING" || command === "TRACK_ANOTHER_BOOKING" || command.startsWith("TRACK_BOOKING:") || command === "CANCEL_BOOKING";
        if (staleIdleOrConfirmedClick || sessionAgeExpired && !isFreshStartOrTrack) {
          if (session.step === "CONFIRMED" && session.confirmedBookingCode) {
            session.threadOwner = "AGENT";
            await messengerSessionStore.saveSessionAsync(session);
            const replySent3 = await dispatchReply(
              `\u23F3 \u0647\u0630\u0627 \u0627\u0644\u0632\u0631 \u064A\u062E\u0635 \u062C\u0644\u0633\u0629 \u062D\u062C\u0632 \u0633\u0627\u0628\u0642\u0629 \u062A\u0645 \u062A\u0623\u0643\u064A\u062F\u0647\u0627 \u0628\u0627\u0644\u0641\u0639\u0644 \u0628\u0631\u0642\u0645 (${session.confirmedBookingCode}).
\u064A\u0645\u0643\u0646\u0643 \u0645\u062A\u0627\u0628\u0639\u0629 \u062D\u062C\u0632\u0643 \u0627\u0644\u062D\u0627\u0644\u064A \u0623\u0648 \u0628\u062F\u0621 \u062D\u062C\u0632 \u062C\u062F\u064A\u062F \u0645\u0646 \u0627\u0644\u0623\u0632\u0631\u0627\u0631 \u0623\u062F\u0646\u0627\u0647:`,
              [
                {
                  content_type: "text",
                  title: "\u0645\u062A\u0627\u0628\u0639\u0629 \u0627\u0644\u062D\u062C\u0632",
                  payload: `TRACK_BOOKING:${session.confirmedBookingCode}`
                },
                { content_type: "text", title: "\u0628\u062F\u0621 \u062D\u062C\u0632 \u062C\u062F\u064A\u062F", payload: "START_BOOKING" },
                { content_type: "text", title: "\u0627\u0644\u0642\u0627\u0626\u0645\u0629 \u0627\u0644\u0631\u0626\u064A\u0633\u064A\u0629", payload: "BACK_TO_CATEGORIES" }
              ]
            );
            await passThreadControl(psid, { metadata: "stale_button_on_confirmed" });
            return {
              handled: true,
              psid,
              step: session.step,
              threadOwner: "AGENT",
              action: "SESSION_EXPIRED",
              bookingCode: session.confirmedBookingCode,
              deliveryFailed: lastDeliveryFailed || void 0,
              replySent: replySent3
            };
          }
          session = await messengerSessionStore.resetSessionAsync(psid);
          session.threadOwner = "AGENT";
          await messengerSessionStore.saveSessionAsync(session);
          const expiredReply = buildSessionExpiredReply();
          const replySent2 = await dispatchReply(
            expiredReply.text,
            expiredReply.quickReplies,
            true,
            expiredReply.attachment
          );
          await passThreadControl(psid, { metadata: "booking_session_expired" });
          return {
            handled: true,
            psid,
            step: session.step,
            threadOwner: "AGENT",
            action: "SESSION_EXPIRED",
            deliveryFailed: lastDeliveryFailed || void 0,
            replySent: replySent2
          };
        }
        if (isOutOfStepStalePayload(command, rawPayload, session)) {
          const fallbackReplies = [
            ...session.items.length > 0 ? [{ content_type: "text", title: "\u0627\u0644\u0639\u0648\u062F\u0629 \u0644\u0644\u0633\u0644\u0629", payload: "VIEW_CART" }] : [],
            { content_type: "text", title: "\u0627\u0644\u0642\u0627\u0626\u0645\u0629 \u0627\u0644\u0631\u0626\u064A\u0633\u064A\u0629", payload: "BACK_TO_CATEGORIES" },
            { content_type: "text", title: "\u0628\u062F\u0621 \u062D\u062C\u0632 \u062C\u062F\u064A\u062F", payload: "START_BOOKING" }
          ];
          const replySent2 = await dispatchReply(
            "\u26A0\uFE0F \u0647\u0630\u0627 \u0627\u0644\u0632\u0631 \u064A\u062E\u0635 \u062E\u0637\u0648\u0629 \u0633\u0627\u0628\u0642\u0629 \u0648\u0642\u062F \u062A\u063A\u064A\u0631\u062A \u062D\u0627\u0644\u0629 \u0627\u0644\u0637\u0644\u0628 \u0627\u0644\u062D\u0627\u0644\u064A\u0629.\n\u064A\u0631\u062C\u0649 \u0627\u0633\u062A\u0643\u0645\u0627\u0644 \u0627\u0644\u062E\u0637\u0648\u0629 \u0627\u0644\u062D\u0627\u0644\u064A\u0629 \u0623\u0648 \u0627\u0644\u0639\u0648\u062F\u0629 \u0644\u0644\u0633\u0644\u0629 \u0623\u0648 \u0627\u0644\u0642\u0627\u0626\u0645\u0629 \u0627\u0644\u0631\u0626\u064A\u0633\u064A\u0629:",
            fallbackReplies
          );
          return {
            handled: true,
            psid,
            step: session.step,
            threadOwner: "BOOKING_FLOW",
            action: "VALIDATION_ERROR",
            deliveryFailed: lastDeliveryFailed || void 0,
            replySent: replySent2
          };
        }
        if (command === "CANCEL_BOOKING" || /^(إلغاء الحجز|الغاء الحجز|إلغاء|الغاء|بدء من جديد|reset|تحدث مع الإدارة|تحدث مع الادارة|تحويل للإدارة|تحويل للادارة|تحدث مع موظف)$/i.test(
          command
        )) {
          session = await messengerSessionStore.resetSessionAsync(psid);
          session.threadOwner = "AGENT";
          await messengerSessionStore.saveSessionAsync(session);
          if (eventKey) {
            await messengerSessionStore.markEventProcessedAsync({
              eventKey,
              psid,
              processedAt: (/* @__PURE__ */ new Date()).toISOString()
            });
          }
          const replySent2 = await dispatchReply(
            '\u062A\u0645 \u0625\u0639\u0627\u062F\u0629 \u062A\u0639\u064A\u064A\u0646 \u0637\u0644\u0628 \u0627\u0644\u062D\u062C\u0632 \u0627\u0644\u062D\u0627\u0644\u064A \u0648\u062A\u062D\u0648\u064A\u0644 \u0627\u0644\u0645\u062D\u0627\u062F\u062B\u0629 \u0644\u0644\u0645\u0633\u0627\u0639\u062F \u0648\u0627\u0644\u0631\u062F \u0627\u0644\u0639\u0627\u0645. \u064A\u0645\u0643\u0646\u0643 \u0628\u062F\u0621 \u062D\u062C\u0632 \u062C\u062F\u064A\u062F \u0641\u064A \u0623\u064A \u0648\u0642\u062A \u0628\u0643\u062A\u0627\u0628\u0629 "\u0628\u062F\u0621 \u062D\u062C\u0632 \u062C\u062F\u064A\u062F".',
            [
              { content_type: "text", title: "\u0628\u062F\u0621 \u062D\u062C\u0632 \u062C\u062F\u064A\u062F", payload: "START_BOOKING" },
              { content_type: "text", title: "\u0627\u0644\u0642\u0627\u0626\u0645\u0629 \u0627\u0644\u0631\u0626\u064A\u0633\u064A\u0629", payload: "BACK_TO_CATEGORIES" }
            ]
          );
          await passThreadControl(psid, { metadata: "booking_cancelled_to_agent" });
          return {
            handled: true,
            psid,
            step: session.step,
            threadOwner: "AGENT",
            action: "CANCELLED",
            replySent: replySent2
          };
        }
        const isTrackAnotherCmd = command === "TRACK_ANOTHER_BOOKING" || /^(متابعة حجز آخر|ادخال رقم حجز آخر|إدخال رقم حجز آخر)$/i.test(command);
        const isTrackCmd = command === "TRACK_BOOKING" || command.startsWith("TRACK_BOOKING:") || /^(متابعة الحجز|متابعة حالة الحجز|تتبع الحجز|متابعة الطلب|حالة الحجز|track\s*booking)$/i.test(
          command
        );
        if (isTrackAnotherCmd || isTrackCmd) {
          const requestedCodeRaw = command.startsWith("TRACK_BOOKING:") ? command.slice("TRACK_BOOKING:".length).trim() : "";
          const canQuickTrackConfirmed = !isTrackAnotherCmd && Boolean(session.confirmedBookingCode && session.confirmedSecurityCode) && (!requestedCodeRaw || requestedCodeRaw.toUpperCase() === session.confirmedBookingCode?.toUpperCase());
          if (canQuickTrackConfirmed && session.confirmedBookingCode && session.confirmedSecurityCode) {
            try {
              const liveBooking = await trackBookingFn(
                session.confirmedBookingCode,
                session.confirmedSecurityCode
              );
              if (!liveBooking) {
                const returnStep = session.confirmedBookingCode ? "CONFIRMED" : "IDLE";
                session.step = returnStep;
                session.trackingBookingCode = void 0;
                session.threadOwner = "AGENT";
                await messengerSessionStore.saveSessionAsync(session);
                const replySent4 = await dispatchReply(
                  `\u26A0\uFE0F \u0631\u0642\u0645 \u0627\u0644\u062D\u062C\u0632 \u063A\u064A\u0631 \u0635\u062D\u064A\u062D \u0623\u0648 \u063A\u064A\u0631 \u0645\u062A\u0627\u062D \u062D\u0627\u0644\u064A\u0627\u064B (${session.confirmedBookingCode}).
\u064A\u0645\u0643\u0646\u0643 \u0625\u062F\u062E\u0627\u0644 \u0631\u0642\u0645 \u062D\u062C\u0632 \u0622\u062E\u0631 \u0623\u0648 \u0628\u062F\u0621 \u062D\u062C\u0632 \u062C\u062F\u064A\u062F:`,
                  [
                    { content_type: "text", title: "\u0645\u062A\u0627\u0628\u0639\u0629 \u062D\u062C\u0632 \u0622\u062E\u0631", payload: "TRACK_ANOTHER_BOOKING" },
                    { content_type: "text", title: "\u0628\u062F\u0621 \u062D\u062C\u0632 \u062C\u062F\u064A\u062F", payload: "START_BOOKING" },
                    { content_type: "text", title: "\u0627\u0644\u0642\u0627\u0626\u0645\u0629 \u0627\u0644\u0631\u0626\u064A\u0633\u064A\u0629", payload: "BACK_TO_CATEGORIES" }
                  ]
                );
                await passThreadControl(psid, { metadata: "tracking_code_not_found" });
                return {
                  handled: true,
                  psid,
                  step: session.step,
                  threadOwner: "AGENT",
                  action: "VALIDATION_ERROR",
                  replySent: replySent4
                };
              }
              const statusReply = buildBookingTrackingStatusReply(liveBooking);
              session.step = "CONFIRMED";
              session.trackingBookingCode = void 0;
              session.threadOwner = "AGENT";
              await messengerSessionStore.saveSessionAsync(session);
              const replySent3 = await dispatchReply(
                statusReply.text,
                statusReply.quickReplies,
                true,
                statusReply.attachment
              );
              await passThreadControl(psid, { metadata: `tracking_shown:${liveBooking.bookingCode}` });
              return {
                handled: true,
                psid,
                step: session.step,
                threadOwner: "AGENT",
                action: "TRACKING_SHOWN",
                bookingId: liveBooking.id,
                bookingCode: liveBooking.bookingCode,
                totalDistributorPrice: liveBooking.totalDistributorPrice,
                replySent: replySent3
              };
            } catch (trackErr) {
              console.warn("[Messenger Tracking] Quick track failed:", trackErr?.message || trackErr);
              const errReply = buildTemporarySystemErrorReply(
                "\u062A\u0639\u0630\u0631 \u062C\u0644\u0628 \u062D\u0627\u0644\u0629 \u0627\u0644\u062D\u062C\u0632 \u0645\u0646 \u0642\u0627\u0639\u062F\u0629 \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A \u0645\u0624\u0642\u062A\u0627\u064B. \u064A\u0631\u062C\u0649 \u0627\u0644\u0645\u062D\u0627\u0648\u0644\u0629 \u0645\u0631\u0629 \u0623\u062E\u0631\u0649 \u0628\u0639\u062F \u0642\u0644\u064A\u0644."
              );
              const replySent3 = await dispatchReply(
                errReply.text,
                errReply.quickReplies,
                false,
                errReply.attachment
              );
              return {
                handled: true,
                psid,
                step: session.step,
                threadOwner: "BOOKING_FLOW",
                action: "DB_ERROR",
                replySent: replySent3
              };
            }
          }
          if (requestedCodeRaw) {
            const candidate = normalizeTrackingCodeCandidate(requestedCodeRaw);
            if (!candidate) {
              session.step = "TRACKING_CODE";
              session.trackingBookingCode = void 0;
              session.threadOwner = "BOOKING_FLOW";
              await messengerSessionStore.saveSessionAsync(session);
              const replySent3 = await dispatchReply(
                `\u26A0\uFE0F \u0631\u0642\u0645 \u0627\u0644\u062D\u062C\u0632 \u063A\u064A\u0631 \u0635\u062D\u064A\u062D.
\u064A\u0631\u062C\u0649 \u0643\u062A\u0627\u0628\u0629 \u0631\u0642\u0645 \u0627\u0644\u062D\u062C\u0632 \u0627\u0644\u0635\u062D\u064A\u062D (\u0645\u062B\u0627\u0644: CLB-2026-1234):`,
                [
                  { content_type: "text", title: "\u0628\u062F\u0621 \u062D\u062C\u0632 \u062C\u062F\u064A\u062F", payload: "START_BOOKING" },
                  { content_type: "text", title: "\u0627\u0644\u0642\u0627\u0626\u0645\u0629 \u0627\u0644\u0631\u0626\u064A\u0633\u064A\u0629", payload: "BACK_TO_CATEGORIES" }
                ]
              );
              return {
                handled: true,
                psid,
                step: session.step,
                threadOwner: "BOOKING_FLOW",
                action: "VALIDATION_ERROR",
                replySent: replySent3
              };
            }
            try {
              const found = await trackBookingFn(candidate);
              if (!found) {
                session.step = "TRACKING_CODE";
                session.trackingBookingCode = void 0;
                session.threadOwner = "BOOKING_FLOW";
                await messengerSessionStore.saveSessionAsync(session);
                const replySent4 = await dispatchReply(
                  `\u26A0\uFE0F \u0631\u0642\u0645 \u0627\u0644\u062D\u062C\u0632 \u063A\u064A\u0631 \u0635\u062D\u064A\u062D \u0623\u0648 \u063A\u064A\u0631 \u0645\u0633\u062C\u0644 \u0644\u062F\u064A\u0646\u0627 (${candidate}).
\u062A\u0623\u0643\u062F \u0645\u0646 \u0627\u0644\u0631\u0642\u0645 \u0648\u0623\u0639\u062F \u0643\u062A\u0627\u0628\u062A\u0647 (\u0645\u062B\u0627\u0644: CLB-2026-1234):`,
                  [
                    { content_type: "text", title: "\u0628\u062F\u0621 \u062D\u062C\u0632 \u062C\u062F\u064A\u062F", payload: "START_BOOKING" },
                    { content_type: "text", title: "\u0627\u0644\u0642\u0627\u0626\u0645\u0629 \u0627\u0644\u0631\u0626\u064A\u0633\u064A\u0629", payload: "BACK_TO_CATEGORIES" }
                  ]
                );
                return {
                  handled: true,
                  psid,
                  step: session.step,
                  threadOwner: "BOOKING_FLOW",
                  action: "VALIDATION_ERROR",
                  replySent: replySent4
                };
              }
              session.step = "TRACKING_VERIFY";
              session.trackingBookingCode = found.bookingCode;
              session.threadOwner = "BOOKING_FLOW";
              await messengerSessionStore.saveSessionAsync(session);
              const replySent3 = await dispatchReply(
                `\u{1F50D} \u062A\u0645 \u0627\u0644\u0639\u062B\u0648\u0631 \u0639\u0644\u0649 \u0627\u0644\u062D\u062C\u0632 \u0631\u0642\u0645: ${found.bookingCode}
\u{1F510} \u0644\u0644\u062A\u062D\u0642\u0642 \u0648\u0627\u0644\u0623\u0645\u0627\u0646\u060C \u064A\u0631\u062C\u0649 \u0625\u062F\u062E\u0627\u0644 \u0631\u0645\u0632 \u0627\u0644\u062A\u062D\u0642\u0642 (4 \u0623\u0631\u0642\u0627\u0645) \u0623\u0648 \u0631\u0642\u0645 \u0627\u0644\u0645\u0648\u0628\u0627\u064A\u0644 \u0627\u0644\u0645\u0633\u062C\u0644 \u0628\u0627\u0644\u0637\u0644\u0628:`,
                [
                  { content_type: "text", title: "\u0645\u062A\u0627\u0628\u0639\u0629 \u062D\u062C\u0632 \u0622\u062E\u0631", payload: "TRACK_ANOTHER_BOOKING" },
                  { content_type: "text", title: "\u0627\u0644\u0642\u0627\u0626\u0645\u0629 \u0627\u0644\u0631\u0626\u064A\u0633\u064A\u0629", payload: "BACK_TO_CATEGORIES" }
                ]
              );
              return {
                handled: true,
                psid,
                step: session.step,
                threadOwner: "BOOKING_FLOW",
                action: "DATA_COLLECTED",
                replySent: replySent3
              };
            } catch (trackErr) {
              console.warn("[Messenger Tracking] Lookup failed:", trackErr?.message || trackErr);
              const errReply = buildTemporarySystemErrorReply(
                "\u062A\u0639\u0630\u0631 \u0627\u0644\u062A\u062D\u0642\u0642 \u0645\u0646 \u0631\u0642\u0645 \u0627\u0644\u062D\u062C\u0632 \u0645\u0624\u0642\u062A\u0627\u064B \u0628\u0633\u0628\u0628 \u0639\u0637\u0644 \u0641\u064A \u0627\u0644\u0627\u062A\u0635\u0627\u0644 \u0628\u0627\u0644\u0646\u0638\u0627\u0645."
              );
              const replySent3 = await dispatchReply(
                errReply.text,
                errReply.quickReplies,
                false,
                errReply.attachment
              );
              return {
                handled: true,
                psid,
                step: session.step,
                threadOwner: "BOOKING_FLOW",
                action: "DB_ERROR",
                replySent: replySent3
              };
            }
          }
          session.step = "TRACKING_CODE";
          session.trackingBookingCode = void 0;
          session.threadOwner = "BOOKING_FLOW";
          await messengerSessionStore.saveSessionAsync(session);
          const replySent2 = await dispatchReply(
            `\u{1F4E6} \u0645\u062A\u0627\u0628\u0639\u0629 \u062D\u0627\u0644\u0629 \u0627\u0644\u062D\u062C\u0632 \u2014 ${CELEBRE_CONFIG.name}
\u0645\u0646 \u0641\u0636\u0644\u0643 \u0623\u0631\u0633\u0644 \u0631\u0642\u0645 \u0627\u0644\u062D\u062C\u0632 \u0627\u0644\u062E\u0627\u0635 \u0628\u0643 (\u0645\u062B\u0627\u0644: CLB-2026-1234):`,
            [
              { content_type: "text", title: "\u0628\u062F\u0621 \u062D\u062C\u0632 \u062C\u062F\u064A\u062F", payload: "START_BOOKING" },
              { content_type: "text", title: "\u0627\u0644\u0642\u0627\u0626\u0645\u0629 \u0627\u0644\u0631\u0626\u064A\u0633\u064A\u0629", payload: "BACK_TO_CATEGORIES" }
            ]
          );
          return {
            handled: true,
            psid,
            step: session.step,
            threadOwner: "BOOKING_FLOW",
            action: "DATA_COLLECTED",
            replySent: replySent2
          };
        }
        if (command === "GET_STARTED" || command === "START_BOOKING" || command === "ORDER_NOW" || command === "INSTANT_ORDER" || command === "BACK_TO_CATEGORIES" || /^(العودة للأقسام|العوده للاقسام|الأقسام|الاقسام|القائمة الرئيسية|العودة للقائمة الرئيسية)$/i.test(
          command
        ) || session.step === "IDLE" && bookingIntent && !/^(ميكس بوكس|سندوتش بوكس|ساندوتش بوكس|CATEGORY:|MENU_PAGE:|MEAL_DETAILS:|SELECT_MEAL:|Sale[-\s]?\d)/i.test(
          command
        )) {
          if (session.step === "CONFIRMED") {
            session = await messengerSessionStore.resetSessionAsync(psid);
          } else {
            session.trackingBookingCode = void 0;
          }
          session.step = "BROWSING_CATEGORY";
          session.threadOwner = "BOOKING_FLOW";
          session.pendingMealCode = void 0;
          session.pendingQuantity = void 0;
          session.pendingDrinkOption = void 0;
          await messengerSessionStore.saveSessionAsync(session);
          if (eventKey) {
            await messengerSessionStore.markEventProcessedAsync({
              eventKey,
              psid,
              processedAt: (/* @__PURE__ */ new Date()).toISOString()
            });
          }
          const welcome = buildWelcomeCategoryReply();
          const replySent2 = await dispatchReply(
            welcome.text,
            welcome.quickReplies,
            true,
            welcome.attachment
          );
          return {
            handled: true,
            psid,
            step: session.step,
            threadOwner: "BOOKING_FLOW",
            action: "GREETING",
            replySent: replySent2
          };
        }
        if (session.step === "TRACKING_CODE") {
          const candidate = normalizeTrackingCodeCandidate(rawText);
          if (!candidate) {
            const replySent2 = await dispatchReply(
              `\u26A0\uFE0F \u0631\u0642\u0645 \u0627\u0644\u062D\u062C\u0632 \u063A\u064A\u0631 \u0635\u062D\u064A\u062D.
\u064A\u0631\u062C\u0649 \u0643\u062A\u0627\u0628\u0629 \u0631\u0642\u0645 \u0627\u0644\u062D\u062C\u0632 \u0627\u0644\u0635\u062D\u064A\u062D (\u0645\u062B\u0627\u0644: CLB-2026-1234 \u0623\u0648 \u0622\u062E\u0631 4 \u0623\u0631\u0642\u0627\u0645 \u0645\u0646 \u0627\u0644\u0643\u0648\u062F):`,
              [
                { content_type: "text", title: "\u0628\u062F\u0621 \u062D\u062C\u0632 \u062C\u062F\u064A\u062F", payload: "START_BOOKING" },
                { content_type: "text", title: "\u0627\u0644\u0642\u0627\u0626\u0645\u0629 \u0627\u0644\u0631\u0626\u064A\u0633\u064A\u0629", payload: "BACK_TO_CATEGORIES" }
              ]
            );
            return {
              handled: true,
              psid,
              step: session.step,
              threadOwner: "BOOKING_FLOW",
              action: "VALIDATION_ERROR",
              replySent: replySent2
            };
          }
          try {
            const found = await trackBookingFn(candidate);
            if (!found) {
              const replySent3 = await dispatchReply(
                `\u26A0\uFE0F \u0631\u0642\u0645 \u0627\u0644\u062D\u062C\u0632 \u063A\u064A\u0631 \u0635\u062D\u064A\u062D \u0623\u0648 \u063A\u064A\u0631 \u0645\u0633\u062C\u0644 \u0644\u062F\u064A\u0646\u0627 (${candidate}).
\u062A\u0623\u0643\u062F \u0645\u0646 \u0635\u062D\u0629 \u0631\u0642\u0645 \u0627\u0644\u062D\u062C\u0632 \u0648\u0623\u0639\u062F \u0625\u0631\u0633\u0627\u0644\u0647\u060C \u0623\u0648 \u0627\u0636\u063A\u0637 \u0639\u0644\u0649 \xAB\u0628\u062F\u0621 \u062D\u062C\u0632 \u062C\u062F\u064A\u062F\xBB:`,
                [
                  { content_type: "text", title: "\u0628\u062F\u0621 \u062D\u062C\u0632 \u062C\u062F\u064A\u062F", payload: "START_BOOKING" },
                  { content_type: "text", title: "\u0627\u0644\u0642\u0627\u0626\u0645\u0629 \u0627\u0644\u0631\u0626\u064A\u0633\u064A\u0629", payload: "BACK_TO_CATEGORIES" }
                ]
              );
              return {
                handled: true,
                psid,
                step: session.step,
                threadOwner: "BOOKING_FLOW",
                action: "VALIDATION_ERROR",
                replySent: replySent3
              };
            }
            session.step = "TRACKING_VERIFY";
            session.trackingBookingCode = found.bookingCode;
            await messengerSessionStore.saveSessionAsync(session);
            const replySent2 = await dispatchReply(
              `\u{1F50D} \u062A\u0645 \u0627\u0644\u0639\u062B\u0648\u0631 \u0639\u0644\u0649 \u0627\u0644\u062D\u062C\u0632 \u0631\u0642\u0645: ${found.bookingCode}
\u{1F510} \u0645\u0646 \u0641\u0636\u0644\u0643 \u0623\u062F\u062E\u0644 \u0631\u0645\u0632 \u0627\u0644\u062A\u062D\u0642\u0642 (4 \u0623\u0631\u0642\u0627\u0645) \u0623\u0648 \u0631\u0642\u0645 \u0627\u0644\u0645\u0648\u0628\u0627\u064A\u0644 \u0627\u0644\u0645\u0633\u062C\u0644 \u0628\u0627\u0644\u0637\u0644\u0628:`,
              [
                { content_type: "text", title: "\u0645\u062A\u0627\u0628\u0639\u0629 \u062D\u062C\u0632 \u0622\u062E\u0631", payload: "TRACK_ANOTHER_BOOKING" },
                { content_type: "text", title: "\u0627\u0644\u0642\u0627\u0626\u0645\u0629 \u0627\u0644\u0631\u0626\u064A\u0633\u064A\u0629", payload: "BACK_TO_CATEGORIES" }
              ]
            );
            return {
              handled: true,
              psid,
              step: session.step,
              threadOwner: "BOOKING_FLOW",
              action: "DATA_COLLECTED",
              replySent: replySent2
            };
          } catch (trackErr) {
            console.warn("[Messenger Tracking] Code lookup error:", trackErr?.message || trackErr);
            const errReply = buildTemporarySystemErrorReply(
              "\u062A\u0639\u0630\u0631 \u062A\u0646\u0641\u064A\u0630 \u0637\u0644\u0628 \u0645\u062A\u0627\u0628\u0639\u0629 \u0627\u0644\u062D\u062C\u0632 \u0645\u0624\u0642\u062A\u0627\u064B \u0628\u0633\u0628\u0628 \u0639\u0637\u0644 \u0641\u064A \u0627\u0644\u0627\u062A\u0635\u0627\u0644 \u0628\u0627\u0644\u0646\u0638\u0627\u0645."
            );
            const replySent2 = await dispatchReply(
              errReply.text,
              errReply.quickReplies,
              false,
              errReply.attachment
            );
            return {
              handled: true,
              psid,
              step: session.step,
              threadOwner: "BOOKING_FLOW",
              action: "DB_ERROR",
              replySent: replySent2
            };
          }
        }
        if (session.step === "TRACKING_VERIFY") {
          const targetCode = session.trackingBookingCode || "";
          const cleanVerify = normalizeArabicDigits(rawText).trim();
          if (!targetCode) {
            session.step = "TRACKING_CODE";
            await messengerSessionStore.saveSessionAsync(session);
            const replySent2 = await dispatchReply(
              `\u{1F4E6} \u064A\u0631\u062C\u0649 \u0625\u062F\u062E\u0627\u0644 \u0631\u0642\u0645 \u0627\u0644\u062D\u062C\u0632 \u0623\u0648\u0644\u0627\u064B (\u0645\u062B\u0627\u0644: CLB-2026-1234):`,
              [
                { content_type: "text", title: "\u0628\u062F\u0621 \u062D\u062C\u0632 \u062C\u062F\u064A\u062F", payload: "START_BOOKING" },
                { content_type: "text", title: "\u0627\u0644\u0642\u0627\u0626\u0645\u0629 \u0627\u0644\u0631\u0626\u064A\u0633\u064A\u0629", payload: "BACK_TO_CATEGORIES" }
              ]
            );
            return {
              handled: true,
              psid,
              step: session.step,
              threadOwner: "BOOKING_FLOW",
              action: "VALIDATION_ERROR",
              replySent: replySent2
            };
          }
          if (cleanVerify.length < 4) {
            const replySent2 = await dispatchReply(
              `\u{1F510} \u0631\u0645\u0632 \u0627\u0644\u062A\u062D\u0642\u0642 \u063A\u064A\u0631 \u0635\u062D\u064A\u062D.
\u064A\u0631\u062C\u0649 \u0625\u062F\u062E\u0627\u0644 \u0631\u0645\u0632 \u0627\u0644\u062A\u062D\u0642\u0642 \u0627\u0644\u0645\u0643\u0648\u0651\u0646 \u0645\u0646 4 \u0623\u0631\u0642\u0627\u0645 \u0623\u0648 \u0631\u0642\u0645 \u0627\u0644\u0645\u0648\u0628\u0627\u064A\u0644 \u0627\u0644\u0645\u0633\u062C\u0644 \u0628\u0627\u0644\u0637\u0644\u0628:`,
              [
                { content_type: "text", title: "\u0645\u062A\u0627\u0628\u0639\u0629 \u062D\u062C\u0632 \u0622\u062E\u0631", payload: "TRACK_ANOTHER_BOOKING" },
                { content_type: "text", title: "\u0627\u0644\u0642\u0627\u0626\u0645\u0629 \u0627\u0644\u0631\u0626\u064A\u0633\u064A\u0629", payload: "BACK_TO_CATEGORIES" }
              ]
            );
            return {
              handled: true,
              psid,
              step: session.step,
              threadOwner: "BOOKING_FLOW",
              action: "VALIDATION_ERROR",
              replySent: replySent2
            };
          }
          try {
            const verifiedBooking = await trackBookingFn(targetCode, cleanVerify);
            if (!verifiedBooking) {
              const replySent3 = await dispatchReply(
                `\u{1F510} \u0631\u0645\u0632 \u0627\u0644\u062A\u062D\u0642\u0642 \u063A\u064A\u0631 \u0635\u062D\u064A\u062D \u0644\u0644\u062D\u062C\u0632 ${targetCode}.
\u062A\u0623\u0643\u062F \u0645\u0646 \u0631\u0645\u0632 \u0627\u0644\u062A\u062D\u0642\u0642 (4 \u0623\u0631\u0642\u0627\u0645) \u0623\u0648 \u0631\u0642\u0645 \u0627\u0644\u0645\u0648\u0628\u0627\u064A\u0644 \u0627\u0644\u0645\u0633\u062C\u0644 \u0648\u0623\u0639\u062F \u0627\u0644\u0645\u062D\u0627\u0648\u0644\u0629:`,
                [
                  { content_type: "text", title: "\u0645\u062A\u0627\u0628\u0639\u0629 \u062D\u062C\u0632 \u0622\u062E\u0631", payload: "TRACK_ANOTHER_BOOKING" },
                  { content_type: "text", title: "\u0628\u062F\u0621 \u062D\u062C\u0632 \u062C\u062F\u064A\u062F", payload: "START_BOOKING" },
                  { content_type: "text", title: "\u0627\u0644\u0642\u0627\u0626\u0645\u0629 \u0627\u0644\u0631\u0626\u064A\u0633\u064A\u0629", payload: "BACK_TO_CATEGORIES" }
                ]
              );
              return {
                handled: true,
                psid,
                step: session.step,
                threadOwner: "BOOKING_FLOW",
                action: "VALIDATION_ERROR",
                replySent: replySent3
              };
            }
            const statusReply = buildBookingTrackingStatusReply(verifiedBooking);
            session.trackingBookingCode = void 0;
            session.step = session.confirmedBookingCode ? "CONFIRMED" : "IDLE";
            session.threadOwner = "AGENT";
            await messengerSessionStore.saveSessionAsync(session);
            const replySent2 = await dispatchReply(
              statusReply.text,
              statusReply.quickReplies,
              true,
              statusReply.attachment
            );
            await passThreadControl(psid, {
              metadata: `tracking_shown:${verifiedBooking.bookingCode}`
            });
            return {
              handled: true,
              psid,
              step: session.step,
              threadOwner: "AGENT",
              action: "TRACKING_SHOWN",
              bookingId: verifiedBooking.id,
              bookingCode: verifiedBooking.bookingCode,
              totalDistributorPrice: verifiedBooking.totalDistributorPrice,
              replySent: replySent2
            };
          } catch (verifyErr) {
            console.warn("[Messenger Tracking] Verify error:", verifyErr?.message || verifyErr);
            const errReply = buildTemporarySystemErrorReply(
              "\u062A\u0639\u0630\u0631 \u062A\u0646\u0641\u064A\u0630 \u0637\u0644\u0628 \u0627\u0644\u062A\u062D\u0642\u0642 \u0645\u0624\u0642\u062A\u0627\u064B \u0628\u0633\u0628\u0628 \u0639\u0637\u0644 \u0641\u064A \u0627\u0644\u0627\u062A\u0635\u0627\u0644 \u0628\u0642\u0627\u0639\u062F\u0629 \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A."
            );
            const replySent2 = await dispatchReply(
              errReply.text,
              errReply.quickReplies,
              false,
              errReply.attachment
            );
            return {
              handled: true,
              psid,
              step: session.step,
              threadOwner: "BOOKING_FLOW",
              action: "DB_ERROR",
              replySent: replySent2
            };
          }
        }
        let meals;
        try {
          meals = await getMealsFn(false);
        } catch (mealsErr) {
          console.warn("[Messenger Booking] getMeals failed:", mealsErr?.message || mealsErr);
          const errReply = buildTemporarySystemErrorReply(
            "\u062A\u0639\u0630\u0631 \u062A\u062D\u0645\u064A\u0644 \u0642\u0627\u0626\u0645\u0629 \u0627\u0644\u0648\u062C\u0628\u0627\u062A \u0645\u0624\u0642\u062A\u0627\u064B \u0628\u0633\u0628\u0628 \u0639\u0637\u0644 \u0641\u064A \u0627\u0644\u0627\u062A\u0635\u0627\u0644 \u0628\u0642\u0627\u0639\u062F\u0629 \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A."
          );
          const replySent2 = await dispatchReply(
            errReply.text,
            errReply.quickReplies,
            false,
            errReply.attachment
          );
          return {
            handled: true,
            psid,
            step: session.step,
            threadOwner: "BOOKING_FLOW",
            action: "DB_ERROR",
            replySent: replySent2
          };
        }
        const isConfirmCommand = command === "CONFIRM_BOOKING" || /^(تأكيد الحجز|تاكيد الحجز|تأكيد|تاكيد|موافق|نعم|نعم أؤكد|أؤكد|اؤكد)$/i.test(command);
        if (isConfirmCommand) {
          if (session.step === "CONFIRMED" && session.confirmedBookingCode) {
            session.threadOwner = "AGENT";
            await messengerSessionStore.saveSessionAsync(session);
            const alreadyReply = buildBookingConfirmationReply({
              bookingCode: session.confirmedBookingCode,
              securityCode: session.confirmedSecurityCode || "",
              totalMealsCount: session.confirmedTotalMealsCount,
              totalDistributorPrice: session.confirmedTotalDistributorPrice,
              eventDate: session.confirmedEventDate,
              deliveryTime: session.confirmedDeliveryTime,
              deliveryAddress: session.confirmedDeliveryAddress,
              isAlreadyRecorded: true
            });
            const replySent2 = await dispatchReply(
              alreadyReply.text,
              alreadyReply.quickReplies,
              true,
              alreadyReply.attachment
            );
            await passThreadControl(psid, { metadata: `already_confirmed:${session.confirmedBookingCode}` });
            return {
              handled: true,
              psid,
              step: session.step,
              threadOwner: "AGENT",
              action: "DUPLICATE_PREVENTED",
              bookingId: session.confirmedBookingId,
              bookingCode: session.confirmedBookingCode,
              source: "Facebook Messenger",
              totalDistributorPrice: session.confirmedTotalDistributorPrice,
              replySent: replySent2
            };
          }
          if (session.step !== "AWAITING_CONFIRMATION") {
            const replySent2 = await dispatchReply(
              "\u26A0\uFE0F \u0644\u0627 \u064A\u0645\u0643\u0646 \u062A\u0623\u0643\u064A\u062F \u0627\u0644\u062D\u062C\u0632 \u0642\u0628\u0644 \u0627\u062E\u062A\u064A\u0627\u0631 \u0627\u0644\u0648\u062C\u0628\u0627\u062A (\u0628\u062D\u062F \u0623\u062F\u0646\u0649 50 \u0648\u062C\u0628\u0629) \u0648\u0627\u0633\u062A\u0643\u0645\u0627\u0644 \u062C\u0645\u064A\u0639 \u0628\u064A\u0627\u0646\u0627\u062A \u0627\u0644\u062A\u0633\u0644\u064A\u0645 \u0648\u0645\u0631\u0627\u062C\u0639\u0629 \u0627\u0644\u0645\u0644\u062E\u0635 \u0627\u0644\u0646\u0647\u0627\u0626\u064A \u0623\u0648\u0644\u0627\u064B."
            );
            return {
              handled: true,
              psid,
              step: session.step,
              action: "CONFIRMATION_REJECTED",
              replySent: replySent2
            };
          }
          const summary = calculateMessengerCartPricing(session.items, meals);
          if (!summary.meetsMinimumOrder || !hasRequiredDeliveryDetails(session)) {
            const replySent2 = await dispatchReply(
              "\u26A0\uFE0F \u0628\u064A\u0627\u0646\u0627\u062A \u0627\u0644\u062D\u062C\u0632 \u063A\u064A\u0631 \u0645\u0643\u062A\u0645\u0644\u0629 \u0623\u0648 \u0623\u0642\u0644 \u0645\u0646 \u0627\u0644\u062D\u062F \u0627\u0644\u0623\u062F\u0646\u0649 (50 \u0648\u062C\u0628\u0629). \u064A\u0631\u062C\u0649 \u0627\u0633\u062A\u0643\u0645\u0627\u0644 \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A \u0627\u0644\u0645\u0637\u0644\u0648\u0628\u0629 \u0623\u0648\u0644\u0627\u064B."
            );
            return {
              handled: true,
              psid,
              step: session.step,
              action: "CONFIRMATION_REJECTED",
              replySent: replySent2
            };
          }
          try {
            const existingInDb = await findByIdempotencyFn(session.draftId);
            if (existingInDb) {
              const fullAddress2 = [existingInDb.deliveryGovernorate, existingInDb.deliveryAddress].filter(Boolean).join(" - ");
              session.step = "CONFIRMED";
              session.threadOwner = "AGENT";
              session.confirmedBookingId = existingInDb.id;
              session.confirmedBookingCode = existingInDb.bookingCode;
              session.confirmedSecurityCode = existingInDb.securityCode;
              session.confirmedTotalMealsCount = existingInDb.totalMealsCount;
              session.confirmedTotalDistributorPrice = existingInDb.totalDistributorPrice;
              session.confirmedEventDate = existingInDb.eventDate;
              session.confirmedDeliveryTime = existingInDb.deliveryTime;
              session.confirmedDeliveryAddress = fullAddress2;
              await messengerSessionStore.saveSessionAsync(session);
              if (eventKey) {
                await messengerSessionStore.markEventProcessedAsync({
                  eventKey,
                  psid,
                  bookingId: existingInDb.id,
                  bookingCode: existingInDb.bookingCode,
                  securityCode: existingInDb.securityCode,
                  totalDistributorPrice: existingInDb.totalDistributorPrice,
                  processedAt: (/* @__PURE__ */ new Date()).toISOString()
                });
              }
              const existingReply = buildBookingConfirmationReply({
                bookingCode: existingInDb.bookingCode,
                securityCode: existingInDb.securityCode,
                totalMealsCount: existingInDb.totalMealsCount,
                totalDistributorPrice: existingInDb.totalDistributorPrice,
                eventDate: existingInDb.eventDate,
                deliveryTime: existingInDb.deliveryTime,
                deliveryAddress: fullAddress2,
                isAlreadyRecorded: true
              });
              const replySent3 = await dispatchReply(
                existingReply.text,
                existingReply.quickReplies,
                true,
                existingReply.attachment
              );
              await passThreadControl(psid, { metadata: `already_confirmed:${existingInDb.bookingCode}` });
              return {
                handled: true,
                psid,
                step: session.step,
                threadOwner: "AGENT",
                action: "DUPLICATE_PREVENTED",
                bookingId: existingInDb.id,
                bookingCode: existingInDb.bookingCode,
                source: existingInDb.source || "Facebook Messenger",
                totalDistributorPrice: existingInDb.totalDistributorPrice,
                replySent: replySent3
              };
            }
            const createdBooking = await createBookingFn({
              customerName: session.customerName,
              customerPhone: session.customerPhone,
              customerWhatsapp: session.customerPhone,
              preferredContact: "whatsapp",
              eventName: session.eventName,
              eventDate: session.eventDate,
              deliveryTime: session.deliveryTime,
              deliveryGovernorate: session.deliveryGovernorate,
              deliveryAddress: session.deliveryAddress,
              notes: session.notes || `\u062D\u062C\u0632 \u0639\u0628\u0631 Facebook Messenger (${psid})`,
              source: "Facebook Messenger",
              idempotencyKey: session.draftId,
              strictPersistence: true,
              items: session.items.map((it) => ({
                mealCode: it.mealCode,
                quantity: it.quantity,
                drinkOption: it.drinkOption,
                orientalSweetOption: it.orientalSweetOption
              }))
            });
            if (!createdBooking?.id || !createdBooking?.bookingCode) {
              throw new Error("BOOKING_CREATION_RETURNED_EMPTY");
            }
            const fullAddress = [
              createdBooking.deliveryGovernorate,
              createdBooking.deliveryAddress
            ].filter(Boolean).join(" - ");
            session.step = "CONFIRMED";
            session.threadOwner = "AGENT";
            session.confirmedBookingId = createdBooking.id;
            session.confirmedBookingCode = createdBooking.bookingCode;
            session.confirmedSecurityCode = createdBooking.securityCode;
            session.confirmedTotalMealsCount = createdBooking.totalMealsCount;
            session.confirmedTotalDistributorPrice = createdBooking.totalDistributorPrice;
            session.confirmedEventDate = createdBooking.eventDate;
            session.confirmedDeliveryTime = createdBooking.deliveryTime;
            session.confirmedDeliveryAddress = fullAddress;
            await messengerSessionStore.saveSessionAsync(session);
            if (eventKey) {
              await messengerSessionStore.markEventProcessedAsync({
                eventKey,
                psid,
                bookingId: createdBooking.id,
                bookingCode: createdBooking.bookingCode,
                securityCode: createdBooking.securityCode,
                totalDistributorPrice: createdBooking.totalDistributorPrice,
                processedAt: (/* @__PURE__ */ new Date()).toISOString()
              });
            }
            const confirmReply = buildBookingConfirmationReply({
              bookingCode: createdBooking.bookingCode,
              securityCode: createdBooking.securityCode,
              totalMealsCount: createdBooking.totalMealsCount,
              totalDistributorPrice: createdBooking.totalDistributorPrice,
              eventDate: createdBooking.eventDate,
              deliveryTime: createdBooking.deliveryTime,
              deliveryAddress: fullAddress,
              isAlreadyRecorded: false
            });
            const replySent2 = await dispatchReply(
              confirmReply.text,
              confirmReply.quickReplies,
              true,
              confirmReply.attachment
            );
            await passThreadControl(psid, {
              metadata: `booking_completed:${createdBooking.bookingCode}`
            });
            return {
              handled: true,
              psid,
              step: session.step,
              threadOwner: "AGENT",
              action: "BOOKING_CREATED",
              bookingId: createdBooking.id,
              bookingCode: createdBooking.bookingCode,
              source: createdBooking.source || "Facebook Messenger",
              totalDistributorPrice: createdBooking.totalDistributorPrice,
              replySent: replySent2
            };
          } catch (err) {
            console.warn("[Messenger Booking] DB creation failed; refusing fake confirmation:", err?.message || err);
            const errReply = buildTemporarySystemErrorReply(
              '\u062A\u0639\u0630\u0631 \u062A\u0646\u0641\u064A\u0630 \u0627\u0644\u0637\u0644\u0628 \u0645\u0624\u0642\u062A\u0627\u064B\u061B \u062A\u0639\u0630\u0631 \u062D\u0641\u0638 \u0627\u0644\u062D\u062C\u0632 \u0641\u064A \u0642\u0627\u0639\u062F\u0629 \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A \u062D\u0627\u0644\u064A\u064B\u0627 \u0648\u0644\u0645 \u064A\u062A\u0645 \u062A\u0633\u062C\u064A\u0644 \u0623\u064A \u062D\u062C\u0632. \u064A\u0631\u062C\u0649 \u0625\u0639\u0627\u062F\u0629 \u0625\u0631\u0633\u0627\u0644 "\u062A\u0623\u0643\u064A\u062F \u0627\u0644\u062D\u062C\u0632" \u0628\u0639\u062F \u0642\u0644\u064A\u0644.'
            );
            const replySent2 = await dispatchReply(
              errReply.text,
              [
                { content_type: "text", title: "\u0625\u0639\u0627\u062F\u0629 \u0627\u0644\u062A\u0623\u0643\u064A\u062F", payload: "CONFIRM_BOOKING" },
                ...errReply.quickReplies
              ],
              false,
              errReply.attachment
            );
            return {
              handled: true,
              psid,
              step: session.step,
              threadOwner: "BOOKING_FLOW",
              action: "DB_ERROR",
              replySent: replySent2
            };
          }
        }
        if (session.step === "CONFIRMED" && bookingIntent) {
          session = await messengerSessionStore.resetSessionAsync(psid);
          session.threadOwner = "BOOKING_FLOW";
          await messengerSessionStore.saveSessionAsync(session);
        }
        const existingCartMealsCount = session.items.reduce(
          (sum, it) => sum + Math.max(0, Number(it.quantity) || 0),
          0
        );
        if (command === "BACK_TO_MENU" || /^(العودة للقائمة|العوده للقائمه|القائمة|المنيو|العروض)$/i.test(command)) {
          const menu = buildCategoryMenuReply(
            meals,
            "standard",
            session.menuPage || 1,
            existingCartMealsCount
          );
          session.selectedCategory = "standard";
          session.menuPage = menu.page;
          session.pendingMealCode = void 0;
          session.pendingQuantity = void 0;
          session.step = "SELECTING_MEAL";
          await messengerSessionStore.saveSessionAsync(session);
          const replySent2 = await dispatchReply(menu.text, menu.quickReplies, true, menu.attachment);
          return { handled: true, psid, step: session.step, action: "MENU_SHOWN", replySent: replySent2 };
        }
        const menuPageMatch = command.match(/^MENU_PAGE:(?:standard|mix_box|sandwich_box):(\d+)$/i);
        if (menuPageMatch || command === "MENU_ALL" || command.startsWith("CATEGORY:") || /^(العروض\s*\(\d+-\d+\)|الصفحة\s*التالية|الصفحة\s*السابقة|عرض القائمة)/i.test(command)) {
          const targetPage = menuPageMatch ? Number(menuPageMatch[1]) : /8-14|التالية/.test(command) ? 2 : /15-19/.test(command) ? 3 : 1;
          const menu = buildCategoryMenuReply(meals, "standard", targetPage, existingCartMealsCount);
          session.selectedCategory = "standard";
          session.menuPage = menu.page;
          session.pendingMealCode = void 0;
          session.pendingQuantity = void 0;
          session.step = "SELECTING_MEAL";
          await messengerSessionStore.saveSessionAsync(session);
          const replySent2 = await dispatchReply(menu.text, menu.quickReplies, true, menu.attachment);
          return { handled: true, psid, step: session.step, action: "MENU_SHOWN", replySent: replySent2 };
        }
        if (command.startsWith("MEAL_DETAILS:")) {
          const detailCode = command.slice("MEAL_DETAILS:".length).trim();
          const parsedDetail = parseMealSelectionText(detailCode, meals);
          if (!parsedDetail) {
            const replySent3 = await dispatchReply(
              "\u0644\u0645 \u0623\u062A\u0639\u0631\u0641 \u0639\u0644\u0649 \u0643\u0648\u062F \u0627\u0644\u0648\u062C\u0628\u0629. \u064A\u0631\u062C\u0649 \u0627\u062E\u062A\u064A\u0627\u0631 \u0639\u0631\u0636 \u0645\u0646 \u0627\u0644\u0642\u0627\u0626\u0645\u0629 (Sale-01 \u0625\u0644\u0649 Sale-20)."
            );
            return { handled: true, psid, step: session.step, action: "VALIDATION_ERROR", replySent: replySent3 };
          }
          const meal = meals.find((m) => m.code === parsedDetail.mealCode);
          session.selectedCategory = "standard";
          session.step = "SELECTING_MEAL";
          await messengerSessionStore.saveSessionAsync(session);
          const detailReply = buildMealDetailReply(meal);
          const replySent2 = await dispatchReply(
            detailReply.text,
            detailReply.quickReplies,
            true,
            detailReply.attachment
          );
          return { handled: true, psid, step: session.step, action: "MEAL_SELECTED", replySent: replySent2 };
        }
        if (session.step === "AWAITING_CONFIRMATION" && /^(تعديل|تعديل السلة|رجوع|EDIT)$/i.test(command)) {
          session.step = "CART_REVIEW";
          session.editingCartIndex = void 0;
          await messengerSessionStore.saveSessionAsync(session);
          const cartReply = buildCartReviewReply(session.items, meals);
          const replySent2 = await dispatchReply(
            cartReply.text,
            cartReply.quickReplies,
            true,
            cartReply.attachment
          );
          return {
            handled: true,
            psid,
            step: session.step,
            action: "DATA_COLLECTED",
            totalDistributorPrice: cartReply.summary.totalDistributorPrice,
            replySent: replySent2
          };
        }
        if (session.step === "AWAITING_CONFIRMATION" && (command === "EDIT_DETAILS" || /^(تعديل البيانات|تعديل بيانات التسليم)$/i.test(command))) {
          const replySent2 = await dispatchReply(
            "\u0627\u062E\u062A\u0631 \u0627\u0644\u0645\u0639\u0644\u0648\u0645\u0629 \u0627\u0644\u062A\u064A \u062A\u0631\u063A\u0628 \u0641\u064A \u062A\u0639\u062F\u064A\u0644\u0647\u0627 \u0623\u0648 \u0627\u0636\u063A\u0637 \xAB\u0627\u0644\u0639\u0648\u062F\u0629 \u0644\u0644\u0645\u0644\u062E\u0635\xBB:",
            [
              { content_type: "text", title: "\u062A\u0639\u062F\u064A\u0644 \u0627\u0644\u0627\u0633\u0645", payload: "EDIT_FIELD:name" },
              { content_type: "text", title: "\u062A\u0639\u062F\u064A\u0644 \u0627\u0644\u0645\u0648\u0628\u0627\u064A\u0644", payload: "EDIT_FIELD:phone" },
              { content_type: "text", title: "\u062A\u0639\u062F\u064A\u0644 \u0627\u0644\u062A\u0627\u0631\u064A\u062E", payload: "EDIT_FIELD:date" },
              { content_type: "text", title: "\u062A\u0639\u062F\u064A\u0644 \u0627\u0644\u0645\u0648\u0639\u062F", payload: "EDIT_FIELD:time" },
              { content_type: "text", title: "\u062A\u0639\u062F\u064A\u0644 \u0627\u0644\u0639\u0646\u0648\u0627\u0646", payload: "EDIT_FIELD:address" },
              { content_type: "text", title: "\u0627\u0644\u0639\u0648\u062F\u0629 \u0644\u0644\u0645\u0644\u062E\u0635", payload: "BACK_TO_SUMMARY" }
            ]
          );
          return { handled: true, psid, step: session.step, action: "DATA_COLLECTED", replySent: replySent2 };
        }
        if (session.step === "AWAITING_CONFIRMATION" && (command === "BACK_TO_SUMMARY" || /^(العودة للملخص|العوده للملخص)$/i.test(command))) {
          const summary = calculateMessengerCartPricing(session.items, meals);
          const replySent2 = await dispatchReply(formatFinalSummaryMessage(session, summary), [
            { content_type: "text", title: "\u062A\u0623\u0643\u064A\u062F \u0627\u0644\u062D\u062C\u0632", payload: "CONFIRM_BOOKING" },
            { content_type: "text", title: "\u062A\u0639\u062F\u064A\u0644 \u0627\u0644\u0633\u0644\u0629", payload: "EDIT" },
            { content_type: "text", title: "\u062A\u0639\u062F\u064A\u0644 \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A", payload: "EDIT_DETAILS" },
            { content_type: "text", title: "\u0625\u0644\u063A\u0627\u0621 \u0627\u0644\u062D\u062C\u0632", payload: "CANCEL_BOOKING" }
          ]);
          return {
            handled: true,
            psid,
            step: session.step,
            action: "SUMMARY_SHOWN",
            totalDistributorPrice: summary.totalDistributorPrice,
            replySent: replySent2
          };
        }
        const editFieldMatch = command.match(/^EDIT_FIELD:(name|phone|date|time|address)$/);
        if (session.step === "AWAITING_CONFIRMATION" && editFieldMatch) {
          const field = editFieldMatch[1];
          if (field === "name") session.customerName = void 0;
          else if (field === "phone") session.customerPhone = void 0;
          else if (field === "date") session.eventDate = void 0;
          else if (field === "time") session.deliveryTime = void 0;
          else if (field === "address") {
            session.deliveryGovernorate = void 0;
            session.deliveryAddress = void 0;
          }
          const next = promptNextMissingDetail(session);
          session.step = next.step;
          await messengerSessionStore.saveSessionAsync(session);
          const replySent2 = await dispatchReply(next.text, next.quickReplies);
          return { handled: true, psid, step: session.step, action: "DATA_COLLECTED", replySent: replySent2 };
        }
        if (command === "VIEW_CART" || /^(عرض السلة|مراجعة السلة|السلة|مراجعة الطلب|العودة للسلة)$/i.test(command)) {
          session.editingCartIndex = void 0;
          if (session.items.length === 0) {
            session.step = "BROWSING_CATEGORY";
            await messengerSessionStore.saveSessionAsync(session);
            const emptyWelcome = buildWelcomeCategoryReply("\u0633\u0644\u0629 \u0627\u0644\u0637\u0644\u0628 \u0641\u0627\u0631\u063A\u0629 \u062D\u0627\u0644\u064A\u0627\u064B \u2014 \u0627\u062E\u062A\u0631 \u0642\u0633\u0645\u0627\u064B \u0644\u0644\u0628\u062F\u0621:");
            const replySent3 = await dispatchReply(
              emptyWelcome.text,
              emptyWelcome.quickReplies,
              true,
              emptyWelcome.attachment
            );
            return { handled: true, psid, step: session.step, action: "MENU_SHOWN", replySent: replySent3 };
          }
          session.step = "CART_REVIEW";
          await messengerSessionStore.saveSessionAsync(session);
          const cartReply = buildCartReviewReply(session.items, meals);
          const replySent2 = await dispatchReply(
            cartReply.text,
            cartReply.quickReplies,
            true,
            cartReply.attachment
          );
          return {
            handled: true,
            psid,
            step: session.step,
            action: "DATA_COLLECTED",
            totalDistributorPrice: cartReply.summary.totalDistributorPrice,
            replySent: replySent2
          };
        }
        if (command === "CART_CLEAR" || /^(تفريغ السلة|مسح السلة)$/i.test(command)) {
          session.items = [];
          session.editingCartIndex = void 0;
          session.pendingMealCode = void 0;
          session.pendingQuantity = void 0;
          session.step = "BROWSING_CATEGORY";
          await messengerSessionStore.saveSessionAsync(session);
          const clearedWelcome = buildWelcomeCategoryReply("\u062A\u0645 \u062A\u0641\u0631\u064A\u063A \u0633\u0644\u0629 \u0627\u0644\u0637\u0644\u0628. \u064A\u0645\u0643\u0646\u0643 \u0628\u062F\u0621 \u0627\u0644\u0627\u062E\u062A\u064A\u0627\u0631 \u0645\u0646 \u062C\u062F\u064A\u062F:");
          const replySent2 = await dispatchReply(
            clearedWelcome.text,
            clearedWelcome.quickReplies,
            true,
            clearedWelcome.attachment
          );
          return { handled: true, psid, step: session.step, action: "MENU_SHOWN", replySent: replySent2 };
        }
        if (command === "CART_MANAGE_LIST" || /^(تعديل \/ حذف صنف|تعديل السلة|ادارة السلة|إدارة السلة|حذف صنف)$/i.test(command)) {
          if (session.items.length === 0) {
            session.step = "BROWSING_CATEGORY";
            session.editingCartIndex = void 0;
            await messengerSessionStore.saveSessionAsync(session);
            const emptyWelcome = buildWelcomeCategoryReply("\u0633\u0644\u0629 \u0627\u0644\u0637\u0644\u0628 \u0641\u0627\u0631\u063A\u0629 \u062D\u0627\u0644\u064A\u0627\u064B \u2014 \u0627\u062E\u062A\u0631 \u0642\u0633\u0645\u0627\u064B \u0644\u0644\u0628\u062F\u0621:");
            const replySent3 = await dispatchReply(
              emptyWelcome.text,
              emptyWelcome.quickReplies,
              true,
              emptyWelcome.attachment
            );
            return { handled: true, psid, step: session.step, action: "MENU_SHOWN", replySent: replySent3 };
          }
          if (session.items.length === 1) {
            session.editingCartIndex = 0;
            session.step = "CART_EDIT_ITEM";
            await messengerSessionStore.saveSessionAsync(session);
            const editPrompt = buildCartItemEditPrompt(session, 0, meals);
            const replySent3 = await dispatchReply(editPrompt.text, editPrompt.quickReplies);
            return { handled: true, psid, step: session.step, action: "DATA_COLLECTED", replySent: replySent3 };
          }
          session.step = "CART_REVIEW";
          session.editingCartIndex = void 0;
          await messengerSessionStore.saveSessionAsync(session);
          const summary = calculateMessengerCartPricing(session.items, meals);
          const manageLines = summary.items.map(
            (it, i) => `${i + 1}) ${it.mealCode} (${it.quantity} \u0648\u062C\u0628\u0629) \u2014 ${it.lineTotalDistributorPrice} \u062C`
          );
          const manageQuickReplies = [];
          for (let i = 0; i < Math.min(summary.items.length, 4); i++) {
            const it = summary.items[i];
            manageQuickReplies.push({
              content_type: "text",
              title: `\u062A\u0639\u062F\u064A\u0644 #${i + 1} ${it.mealCode}`.slice(0, 20),
              payload: `CART_EDIT_QTY:${i}`
            });
            manageQuickReplies.push({
              content_type: "text",
              title: `\u062D\u0630\u0641 #${i + 1} ${it.mealCode}`.slice(0, 20),
              payload: `CART_REMOVE:${i}`
            });
          }
          manageQuickReplies.push({ content_type: "text", title: "\u062A\u0641\u0631\u064A\u063A \u0627\u0644\u0633\u0644\u0629", payload: "CART_CLEAR" });
          manageQuickReplies.push({ content_type: "text", title: "\u0627\u0644\u0639\u0648\u062F\u0629 \u0644\u0644\u0633\u0644\u0629", payload: "VIEW_CART" });
          const replySent2 = await dispatchReply(
            `\u0625\u062F\u0627\u0631\u0629 \u0623\u0635\u0646\u0627\u0641 \u0627\u0644\u0633\u0644\u0629:
${manageLines.join("\n")}

\u0627\u062E\u062A\u0631 \u0627\u0644\u0635\u0646\u0641 \u0627\u0644\u0630\u064A \u062A\u0631\u064A\u062F \u062A\u0639\u062F\u064A\u0644 \u0643\u0645\u064A\u062A\u0647 \u0623\u0648 \u062D\u0630\u0641\u0647:`,
            manageQuickReplies
          );
          return {
            handled: true,
            psid,
            step: session.step,
            action: "DATA_COLLECTED",
            totalDistributorPrice: summary.totalDistributorPrice,
            replySent: replySent2
          };
        }
        const cartIncMatch = command.match(/^CART_INC_10:(\d+)$/);
        if (cartIncMatch) {
          const idx = Number(cartIncMatch[1]);
          if (!Number.isInteger(idx) || idx < 0 || idx >= session.items.length) {
            const replySent3 = await dispatchReply("\u062A\u0639\u0630\u0631 \u0627\u0644\u0639\u062B\u0648\u0631 \u0639\u0644\u0649 \u0627\u0644\u0635\u0646\u0641 \u0627\u0644\u0645\u0637\u0644\u0648\u0628 \u0641\u064A \u0627\u0644\u0633\u0644\u0629.", [
              { content_type: "text", title: "\u0627\u0644\u0639\u0648\u062F\u0629 \u0644\u0644\u0633\u0644\u0629", payload: "VIEW_CART" }
            ]);
            return { handled: true, psid, step: session.step, action: "VALIDATION_ERROR", replySent: replySent3 };
          }
          session.items[idx].quantity = Math.min(5e3, session.items[idx].quantity + 10);
          session.step = "CART_REVIEW";
          session.editingCartIndex = void 0;
          await messengerSessionStore.saveSessionAsync(session);
          const cartReply = buildCartReviewReply(
            session.items,
            meals,
            `\u2705 \u062A\u0645 \u0632\u064A\u0627\u062F\u0629 \u0643\u0645\u064A\u0629 ${session.items[idx].mealCode} \u0625\u0644\u0649 ${session.items[idx].quantity} \u0648\u062C\u0628\u0629.`
          );
          const replySent2 = await dispatchReply(
            cartReply.text,
            cartReply.quickReplies,
            true,
            cartReply.attachment
          );
          return {
            handled: true,
            psid,
            step: session.step,
            action: "DATA_COLLECTED",
            totalDistributorPrice: cartReply.summary.totalDistributorPrice,
            replySent: replySent2
          };
        }
        const cartRemoveMatch = command.match(/^CART_REMOVE:(\d+)$/);
        if (cartRemoveMatch) {
          const idx = Number(cartRemoveMatch[1]);
          if (!Number.isInteger(idx) || idx < 0 || idx >= session.items.length) {
            const replySent3 = await dispatchReply("\u062A\u0639\u0630\u0631 \u0627\u0644\u0639\u062B\u0648\u0631 \u0639\u0644\u0649 \u0627\u0644\u0635\u0646\u0641 \u0627\u0644\u0645\u0637\u0644\u0648\u0628 \u062D\u0630\u0641\u0647 \u0641\u064A \u0627\u0644\u0633\u0644\u0629.", [
              { content_type: "text", title: "\u0627\u0644\u0639\u0648\u062F\u0629 \u0644\u0644\u0633\u0644\u0629", payload: "VIEW_CART" }
            ]);
            return { handled: true, psid, step: session.step, action: "VALIDATION_ERROR", replySent: replySent3 };
          }
          const removed = session.items[idx];
          session.items.splice(idx, 1);
          session.editingCartIndex = void 0;
          if (session.items.length === 0) {
            session.step = "BROWSING_CATEGORY";
            await messengerSessionStore.saveSessionAsync(session);
            const emptyAfterRemove = buildWelcomeCategoryReply(
              `\u062A\u0645 \u062D\u0630\u0641 ${removed.mealCode} \u0645\u0646 \u0627\u0644\u0633\u0644\u0629. \u0627\u0644\u0633\u0644\u0629 \u0641\u0627\u0631\u063A\u0629 \u062D\u0627\u0644\u064A\u0627\u064B \u2014 \u0627\u062E\u062A\u0631 \u0642\u0633\u0645\u0627\u064B \u0644\u0625\u0636\u0627\u0641\u0629 \u0648\u062C\u0628\u0629:`
            );
            const replySent3 = await dispatchReply(
              emptyAfterRemove.text,
              emptyAfterRemove.quickReplies,
              true,
              emptyAfterRemove.attachment
            );
            return {
              handled: true,
              psid,
              step: session.step,
              action: "DATA_COLLECTED",
              totalDistributorPrice: 0,
              replySent: replySent3
            };
          }
          session.step = "CART_REVIEW";
          await messengerSessionStore.saveSessionAsync(session);
          const cartReply = buildCartReviewReply(
            session.items,
            meals,
            `\u062A\u0645 \u062D\u0630\u0641 ${removed.mealCode} \u0645\u0646 \u0627\u0644\u0633\u0644\u0629 \u0648\u062A\u062D\u062F\u064A\u062B \u0627\u0644\u0625\u062C\u0645\u0627\u0644\u064A.`
          );
          const replySent2 = await dispatchReply(
            cartReply.text,
            cartReply.quickReplies,
            true,
            cartReply.attachment
          );
          return {
            handled: true,
            psid,
            step: session.step,
            action: "DATA_COLLECTED",
            totalDistributorPrice: cartReply.summary.totalDistributorPrice,
            replySent: replySent2
          };
        }
        const cartEditMatch = command.match(/^CART_EDIT_QTY:(\d+)$/);
        if (cartEditMatch) {
          const idx = Number(cartEditMatch[1]);
          if (!Number.isInteger(idx) || idx < 0 || idx >= session.items.length) {
            const replySent3 = await dispatchReply("\u062A\u0639\u0630\u0631 \u0627\u0644\u0639\u062B\u0648\u0631 \u0639\u0644\u0649 \u0627\u0644\u0635\u0646\u0641 \u0627\u0644\u0645\u0637\u0644\u0648\u0628 \u062A\u0639\u062F\u064A\u0644\u0647 \u0641\u064A \u0627\u0644\u0633\u0644\u0629.", [
              { content_type: "text", title: "\u0627\u0644\u0639\u0648\u062F\u0629 \u0644\u0644\u0633\u0644\u0629", payload: "VIEW_CART" }
            ]);
            return { handled: true, psid, step: session.step, action: "VALIDATION_ERROR", replySent: replySent3 };
          }
          session.editingCartIndex = idx;
          session.step = "CART_EDIT_ITEM";
          await messengerSessionStore.saveSessionAsync(session);
          const editPrompt = buildCartItemEditPrompt(session, idx, meals);
          const replySent2 = await dispatchReply(editPrompt.text, editPrompt.quickReplies);
          return { handled: true, psid, step: session.step, action: "DATA_COLLECTED", replySent: replySent2 };
        }
        if (command === "ADD_MORE_MEALS" || /^(اضافة وجبة|إضافة وجبة|إضافة وجبة أخرى)$/i.test(command)) {
          session.step = "BROWSING_CATEGORY";
          session.editingCartIndex = void 0;
          session.pendingMealCode = void 0;
          session.pendingQuantity = void 0;
          await messengerSessionStore.saveSessionAsync(session);
          const addMoreWelcome = buildWelcomeCategoryReply("\u0627\u062E\u062A\u0631 \u0627\u0644\u0642\u0633\u0645 \u0644\u0625\u0636\u0627\u0641\u0629 \u0648\u062C\u0628\u0629 \u0623\u062E\u0631\u0649 \u0644\u0644\u0637\u0644\u0628:");
          const replySent2 = await dispatchReply(
            addMoreWelcome.text,
            addMoreWelcome.quickReplies,
            true,
            addMoreWelcome.attachment
          );
          return { handled: true, psid, step: session.step, action: "MENU_SHOWN", replySent: replySent2 };
        }
        if (command === "PROCEED_CHECKOUT" || /^(إتمام الطلب|اتمام الطلب|التالي|متابعة|checkout)$/i.test(command) || session.step === "CART_REVIEW" && /^(تمام|ماشي|كمل|أكمل|اكمل|استكمال|حجز|احجز|تجهيز الحجز|تثبيت الطلب)$/i.test(command)) {
          session.editingCartIndex = void 0;
          if (session.items.length === 0) {
            const replySent3 = await dispatchReply(
              "\u0633\u0644\u0629 \u0627\u0644\u0637\u0644\u0628 \u0641\u0627\u0631\u063A\u0629 \u062D\u0627\u0644\u064A\u064B\u0627. \u064A\u0631\u062C\u0649 \u0627\u062E\u062A\u064A\u0627\u0631 \u0648\u062C\u0628\u0629 \u0648\u0627\u062D\u062F\u0629 \u0639\u0644\u0649 \u0627\u0644\u0623\u0642\u0644 (\u0627\u0644\u062D\u062F \u0627\u0644\u0623\u062F\u0646\u0649 50 \u0648\u062C\u0628\u0629)."
            );
            return { handled: true, psid, step: session.step, action: "MINIMUM_NOT_MET", replySent: replySent3 };
          }
          const summary = calculateMessengerCartPricing(session.items, meals);
          if (!summary.meetsMinimumOrder) {
            session.step = "CART_REVIEW";
            await messengerSessionStore.saveSessionAsync(session);
            const replySent3 = await dispatchReply(
              `\u26A0\uFE0F \u0639\u0630\u0631\u064B\u0627\u060C \u0627\u0644\u062D\u062F \u0627\u0644\u0623\u062F\u0646\u0649 \u0644\u0644\u062D\u062C\u0632 \u0647\u0648 50 \u0648\u062C\u0628\u0629.
\u0625\u062C\u0645\u0627\u0644\u064A \u0637\u0644\u0628\u0643 \u0627\u0644\u062D\u0627\u0644\u064A ${summary.totalMealsCount} \u0648\u062C\u0628\u0629\u060C \u064A\u0631\u062C\u0649 \u0625\u0636\u0627\u0641\u0629 ${summary.missingMealsCount} \u0648\u062C\u0628\u0629 \u0639\u0644\u0649 \u0627\u0644\u0623\u0642\u0644 \u0644\u0644\u0645\u062A\u0627\u0628\u0639\u0629.`,
              [
                { content_type: "text", title: "\u0627\u0644\u0639\u0631\u0648\u0636 (1-7)", payload: "MENU_PAGE:standard:1" },
                { content_type: "text", title: "\u0627\u0644\u0639\u0631\u0648\u0636 (8-14)", payload: "MENU_PAGE:standard:2" },
                { content_type: "text", title: "\u062A\u0639\u062F\u064A\u0644 / \u062D\u0630\u0641 \u0635\u0646\u0641", payload: "CART_MANAGE_LIST" }
              ]
            );
            return { handled: true, psid, step: session.step, action: "MINIMUM_NOT_MET", replySent: replySent3 };
          }
          const nextPrompt = promptNextMissingDetail(session);
          session.step = nextPrompt.step;
          await messengerSessionStore.saveSessionAsync(session);
          const replySent2 = await dispatchReply(nextPrompt.text, nextPrompt.quickReplies);
          return { handled: true, psid, step: session.step, action: "DATA_COLLECTED", replySent: replySent2 };
        }
        if (session.step === "CART_EDIT_ITEM" && typeof session.editingCartIndex === "number" && session.items[session.editingCartIndex]) {
          const idx = session.editingCartIndex;
          const targetItem = session.items[idx];
          let nextQty = null;
          const deltaMatch = command.match(/^CART_DELTA:(-?\d+)$/);
          const setMatch = command.match(/^CART_SET_QTY:(\d+)$/);
          if (deltaMatch) {
            nextQty = targetItem.quantity + Number(deltaMatch[1]);
          } else if (setMatch) {
            nextQty = Number(setMatch[1]);
          } else {
            const cleanedQtyInput = normalizeArabicDigits(command).trim();
            const singleQtyMatch = cleanedQtyInput.match(/^(\d+)(?:\s*(?:وجبة|وجبات|بوكس))?$/);
            if (singleQtyMatch) {
              nextQty = Math.floor(Number(singleQtyMatch[1]));
            }
          }
          if (nextQty === null || !Number.isFinite(nextQty) || nextQty < 1 || nextQty > 5e3) {
            const replySent3 = await dispatchReply(
              "\u064A\u0631\u062C\u0649 \u0625\u062F\u062E\u0627\u0644 \u0643\u0645\u064A\u0629 \u0635\u062D\u064A\u062D\u0629 \u0628\u064A\u0646 1 \u0648 5000 \u0648\u062C\u0628\u0629\u060C \u0623\u0648 \u0627\u0644\u0636\u063A\u0637 \u0639\u0644\u0649 \xAB\u062D\u0630\u0641 \u0627\u0644\u0635\u0646\u0641\xBB \u0644\u0625\u0632\u0627\u0644\u062A\u0647 \u0645\u0646 \u0627\u0644\u0633\u0644\u0629:",
              [
                { content_type: "text", title: "+10 \u0648\u062C\u0628\u0627\u062A", payload: "CART_DELTA:10" },
                { content_type: "text", title: "\u062D\u0630\u0641 \u0627\u0644\u0635\u0646\u0641", payload: `CART_REMOVE:${idx}` },
                { content_type: "text", title: "\u0627\u0644\u0639\u0648\u062F\u0629 \u0644\u0644\u0633\u0644\u0629", payload: "VIEW_CART" }
              ]
            );
            return { handled: true, psid, step: session.step, action: "VALIDATION_ERROR", replySent: replySent3 };
          }
          session.items[idx].quantity = nextQty;
          session.editingCartIndex = void 0;
          session.step = "CART_REVIEW";
          await messengerSessionStore.saveSessionAsync(session);
          const cartReply = buildCartReviewReply(
            session.items,
            meals,
            `\u2705 \u062A\u0645 \u062A\u0639\u062F\u064A\u0644 \u0643\u0645\u064A\u0629 ${targetItem.mealCode} \u0625\u0644\u0649 ${nextQty} \u0648\u062C\u0628\u0629 \u0648\u062A\u062D\u062F\u064A\u062B \u0627\u0644\u0625\u062C\u0645\u0627\u0644\u064A.`
          );
          const replySent2 = await dispatchReply(
            cartReply.text,
            cartReply.quickReplies,
            true,
            cartReply.attachment
          );
          return {
            handled: true,
            psid,
            step: session.step,
            action: "DATA_COLLECTED",
            totalDistributorPrice: cartReply.summary.totalDistributorPrice,
            replySent: replySent2
          };
        }
        const mealPayloadCode = command.startsWith("SELECT_MEAL:") ? command.slice("SELECT_MEAL:".length).trim() : null;
        if (mealPayloadCode || ["IDLE", "BROWSING_CATEGORY", "SELECTING_MEAL", "SELECTING_QTY", "CART_REVIEW"].includes(
          session.step
        ) && /sale[-\s]?\d{1,2}/i.test(command)) {
          const parsed = mealPayloadCode ? parseMealSelectionText(mealPayloadCode, meals) : parseMealSelectionText(command, meals);
          if (!parsed) {
            const replySent3 = await dispatchReply(
              "\u0644\u0645 \u0623\u062A\u0639\u0631\u0641 \u0639\u0644\u0649 \u0643\u0648\u062F \u0627\u0644\u0648\u062C\u0628\u0629. \u064A\u0631\u062C\u0649 \u0643\u062A\u0627\u0628\u0629 \u0627\u0644\u0643\u0648\u062F \u0645\u0646 Sale-01 \u0625\u0644\u0649 Sale-20."
            );
            return { handled: true, psid, step: session.step, action: "VALIDATION_ERROR", replySent: replySent3 };
          }
          const meal = meals.find((m) => m.code === parsed.mealCode);
          if (parsed.quantity) {
            addOrMergeCartItem(session, {
              mealCode: meal.code,
              quantity: parsed.quantity,
              drinkOption: parsed.drinkOption || "standard",
              orientalSweetOption: parsed.orientalSweetOption || "none"
            });
            session.pendingMealCode = void 0;
            session.pendingQuantity = void 0;
            session.pendingDrinkOption = void 0;
            session.editingCartIndex = void 0;
            session.step = "CART_REVIEW";
            await messengerSessionStore.saveSessionAsync(session);
            const cartReply = buildCartReviewReply(
              session.items,
              meals,
              `\u2705 \u062A\u0645\u062A \u0625\u0636\u0627\u0641\u0629 ${meal.code} \u0644\u0644\u0633\u0644\u0629 \u0628\u0646\u062C\u0627\u062D.`
            );
            const replySent3 = await dispatchReply(
              cartReply.text,
              cartReply.quickReplies,
              true,
              cartReply.attachment
            );
            return {
              handled: true,
              psid,
              step: session.step,
              action: "ITEM_ADDED",
              totalDistributorPrice: cartReply.summary.totalDistributorPrice,
              replySent: replySent3
            };
          }
          session.pendingMealCode = meal.code;
          session.selectedCategory = meal.category;
          session.step = "SELECTING_QTY";
          await messengerSessionStore.saveSessionAsync(session);
          const replySent2 = await dispatchReply(
            `\u2705 \u062A\u0645 \u0627\u062E\u062A\u064A\u0627\u0631: ${!meal.name || meal.name === meal.code ? meal.code : `${meal.code} \u2014 ${meal.name}`}
\u0627\u0644\u0645\u0643\u0648\u0646\u0627\u062A: ${meal.ingredients}
\u0627\u0644\u0633\u0639\u0631 \u0627\u0644\u0645\u0639\u062A\u0645\u062F: ${meal.distributorPrice} \u062C\u0646\u064A\u0647 \u0644\u0644\u0648\u062C\u0628\u0629

\u0643\u0645 \u0639\u062F\u062F \u0627\u0644\u0648\u062C\u0628\u0627\u062A \u0627\u0644\u0645\u0637\u0644\u0648\u0628 \u0645\u0646 \u0647\u0630\u0627 \u0627\u0644\u0635\u0646\u0641\u061F
\u064A\u0645\u0643\u0646\u0643 \u0627\u062E\u062A\u064A\u0627\u0631 \u0639\u062F\u062F \u0633\u0631\u064A\u0639 \u0628\u0627\u0644\u0623\u0633\u0641\u0644 \u0623\u0648 \u0643\u062A\u0627\u0628\u0629 \u0623\u064A \u0631\u0642\u0645 (\u0645\u062B\u0627\u0644: 50):`,
            [
              { content_type: "text", title: "50 \u0648\u062C\u0628\u0629", payload: "SELECT_QTY:50" },
              { content_type: "text", title: "75 \u0648\u062C\u0628\u0629", payload: "SELECT_QTY:75" },
              { content_type: "text", title: "100 \u0648\u062C\u0628\u0629", payload: "SELECT_QTY:100" },
              { content_type: "text", title: "\u0627\u0644\u0639\u0648\u062F\u0629 \u0644\u0644\u0642\u0627\u0626\u0645\u0629", payload: "BACK_TO_MENU" },
              { content_type: "text", title: "\u0627\u0644\u0639\u0648\u062F\u0629 \u0644\u0644\u0623\u0642\u0633\u0627\u0645", payload: "BACK_TO_CATEGORIES" }
            ]
          );
          return { handled: true, psid, step: session.step, action: "MEAL_SELECTED", replySent: replySent2 };
        }
        if (session.step === "SELECTING_QTY" && session.pendingMealCode) {
          const qtySource = command.startsWith("SELECT_QTY:") ? command.slice("SELECT_QTY:".length).trim() : command;
          const qtyNum = Number(normalizeArabicDigits(qtySource).replace(/[^\d]/g, ""));
          if (!Number.isFinite(qtyNum) || qtyNum <= 0 || qtyNum > 5e3) {
            const replySent3 = await dispatchReply(
              "\u064A\u0631\u062C\u0649 \u0625\u062F\u062E\u0627\u0644 \u0639\u062F\u062F \u0635\u062D\u064A\u062D \u0644\u0644\u0648\u062C\u0628\u0627\u062A (\u0645\u062B\u0627\u0644: 50 \u0623\u0648 25) \u0623\u0648 \u0627\u0633\u062A\u062E\u062F\u0627\u0645 \u0623\u0632\u0631\u0627\u0631 \u0627\u0644\u062A\u0646\u0642\u0644 \u0628\u0627\u0644\u0623\u0633\u0641\u0644:",
              [
                { content_type: "text", title: "50 \u0648\u062C\u0628\u0629", payload: "SELECT_QTY:50" },
                { content_type: "text", title: "75 \u0648\u062C\u0628\u0629", payload: "SELECT_QTY:75" },
                { content_type: "text", title: "\u0627\u0644\u0639\u0648\u062F\u0629 \u0644\u0644\u0642\u0627\u0626\u0645\u0629", payload: "BACK_TO_MENU" }
              ]
            );
            return { handled: true, psid, step: session.step, action: "VALIDATION_ERROR", replySent: replySent3 };
          }
          session.pendingQuantity = Math.floor(qtyNum);
          session.step = "SELECTING_DRINK";
          await messengerSessionStore.saveSessionAsync(session);
          const replySent2 = await dispatchReply(
            `\u062A\u0645 \u062A\u062D\u062F\u064A\u062F ${session.pendingQuantity} \u0648\u062C\u0628\u0629 \u0645\u0646 ${session.pendingMealCode}.
\u0627\u062E\u062A\u0631 \u062A\u0641\u0636\u064A\u0644 \u0627\u0644\u0645\u0634\u0631\u0648\u0628:`,
            [
              { content_type: "text", title: "\u0639\u0635\u064A\u0631 \u062C\u0647\u064A\u0646\u0629 (\u0645\u062C\u0627\u0646\u064A)", payload: "DRINK:standard" },
              { content_type: "text", title: "\u0628\u062F\u0648\u0646 \u0639\u0635\u064A\u0631 (-5 \u062C)", payload: "DRINK:no_juice" },
              { content_type: "text", title: `\u0643\u0627\u0646\u0632 (+${CELEBRE_CONFIG.drinkAdjustments.pepsiExtra} \u062C)`, payload: "DRINK:pepsi" }
            ]
          );
          return { handled: true, psid, step: session.step, action: "DATA_COLLECTED", replySent: replySent2 };
        }
        if (session.step === "SELECTING_DRINK" && session.pendingMealCode && session.pendingQuantity) {
          let drink = null;
          if (command === "DRINK:standard" || /عصير\s*(جهينة|بخيرة)|مجاني|standard/i.test(lowerCmd)) {
            drink = "standard";
          } else if (command === "DRINK:no_juice" || /بدون\s*عصير|no_juice/i.test(lowerCmd)) {
            drink = "no_juice";
          } else if (command === "DRINK:pepsi" || /كانز|بيبسي|pepsi/i.test(lowerCmd)) {
            drink = "pepsi";
          }
          if (!drink) {
            const replySent3 = await dispatchReply("\u0627\u062E\u062A\u0631 \u0623\u062D\u062F \u062E\u064A\u0627\u0631\u0627\u062A \u0627\u0644\u0645\u0634\u0631\u0648\u0628 \u0627\u0644\u062A\u0627\u0644\u064A\u0629:", [
              { content_type: "text", title: "\u0639\u0635\u064A\u0631 \u062C\u0647\u064A\u0646\u0629 (\u0645\u062C\u0627\u0646\u064A)", payload: "DRINK:standard" },
              { content_type: "text", title: "\u0628\u062F\u0648\u0646 \u0639\u0635\u064A\u0631 (-5 \u062C)", payload: "DRINK:no_juice" },
              { content_type: "text", title: `\u0643\u0627\u0646\u0632 (+${CELEBRE_CONFIG.drinkAdjustments.pepsiExtra} \u062C)`, payload: "DRINK:pepsi" }
            ]);
            return { handled: true, psid, step: session.step, action: "VALIDATION_ERROR", replySent: replySent3 };
          }
          session.pendingDrinkOption = drink;
          session.step = "SELECTING_SWEET";
          await messengerSessionStore.saveSessionAsync(session);
          const replySent2 = await dispatchReply(
            "\u0647\u0644 \u062A\u0631\u063A\u0628 \u0641\u064A \u0625\u0636\u0627\u0641\u0629 \u062D\u0644\u0648\u0649 \u0634\u0631\u0642\u064A \u0644\u0644\u0639\u0644\u0628\u0629\u061F",
            [
              { content_type: "text", title: "\u0628\u062F\u0648\u0646 \u062D\u0644\u0648\u0649 \u0634\u0631\u0642\u064A", payload: "SWEET:none" },
              { content_type: "text", title: "\u0625\u0636\u0627\u0641\u0629 \u0634\u0631\u0642\u064A (+20 \u062C)", payload: "SWEET:add_with_juice" },
              { content_type: "text", title: "\u0627\u0633\u062A\u0628\u062F\u0627\u0644 \u0627\u0644\u0639\u0635\u064A\u0631 (+15 \u062C)", payload: "SWEET:replace_juice" }
            ]
          );
          return { handled: true, psid, step: session.step, action: "DATA_COLLECTED", replySent: replySent2 };
        }
        if (session.step === "SELECTING_SWEET" && session.pendingMealCode && session.pendingQuantity) {
          let sweet = null;
          if (command === "SWEET:none" || /بدون\s*حلو|لا|none/i.test(lowerCmd)) {
            sweet = "none";
          } else if (command === "SWEET:add_with_juice" || /اضافة|إضافة|20|add_with_juice/i.test(lowerCmd)) {
            sweet = "add_with_juice";
          } else if (command === "SWEET:replace_juice" || /استبدال|15|replace_juice/i.test(lowerCmd)) {
            sweet = "replace_juice";
          }
          if (!sweet) {
            const replySent3 = await dispatchReply("\u0627\u062E\u062A\u0631 \u0623\u062D\u062F \u062E\u064A\u0627\u0631\u0627\u062A \u0627\u0644\u062D\u0644\u0648\u0649 \u0627\u0644\u0634\u0631\u0642\u064A:", [
              { content_type: "text", title: "\u0628\u062F\u0648\u0646 \u062D\u0644\u0648\u0649 \u0634\u0631\u0642\u064A", payload: "SWEET:none" },
              { content_type: "text", title: "\u0625\u0636\u0627\u0641\u0629 \u0634\u0631\u0642\u064A (+20 \u062C)", payload: "SWEET:add_with_juice" },
              { content_type: "text", title: "\u0627\u0633\u062A\u0628\u062F\u0627\u0644 \u0627\u0644\u0639\u0635\u064A\u0631 (+15 \u062C)", payload: "SWEET:replace_juice" }
            ]);
            return { handled: true, psid, step: session.step, action: "VALIDATION_ERROR", replySent: replySent3 };
          }
          addOrMergeCartItem(session, {
            mealCode: session.pendingMealCode,
            quantity: session.pendingQuantity,
            drinkOption: session.pendingDrinkOption || "standard",
            orientalSweetOption: sweet
          });
          session.pendingMealCode = void 0;
          session.pendingQuantity = void 0;
          session.pendingDrinkOption = void 0;
          session.editingCartIndex = void 0;
          session.step = "CART_REVIEW";
          await messengerSessionStore.saveSessionAsync(session);
          const cartReply = buildCartReviewReply(
            session.items,
            meals,
            "\u2705 \u062A\u0645\u062A \u0625\u0636\u0627\u0641\u0629 \u0627\u0644\u0635\u0646\u0641 \u0625\u0644\u0649 \u0627\u0644\u0633\u0644\u0629."
          );
          const replySent2 = await dispatchReply(
            cartReply.text,
            cartReply.quickReplies,
            true,
            cartReply.attachment
          );
          return {
            handled: true,
            psid,
            step: session.step,
            action: "ITEM_ADDED",
            totalDistributorPrice: cartReply.summary.totalDistributorPrice,
            replySent: replySent2
          };
        }
        if (session.step === "COLLECT_NAME") {
          if (rawText.length < 2) {
            const replySent3 = await dispatchReply("\u064A\u0631\u062C\u0649 \u0625\u062F\u062E\u0627\u0644 \u0627\u0633\u0645 \u0627\u0644\u0639\u0645\u064A\u0644 \u0628\u0634\u0643\u0644 \u0635\u062D\u064A\u062D (\u062D\u0631\u0641\u0627\u0646 \u0639\u0644\u0649 \u0627\u0644\u0623\u0642\u0644).");
            return { handled: true, psid, step: session.step, action: "VALIDATION_ERROR", replySent: replySent3 };
          }
          session.customerName = rawText;
          const next = promptNextMissingDetail(session);
          session.step = next.step;
          await messengerSessionStore.saveSessionAsync(session);
          const replySent2 = await dispatchReply(next.text, next.quickReplies);
          return { handled: true, psid, step: session.step, action: "DATA_COLLECTED", replySent: replySent2 };
        }
        if (session.step === "COLLECT_PHONE") {
          const phone = parseEgyptianPhone(rawText);
          if (!phone) {
            const replySent3 = await dispatchReply(
              "\u0631\u0642\u0645 \u0627\u0644\u0647\u0627\u062A\u0641 \u063A\u064A\u0631 \u0635\u062D\u064A\u062D. \u064A\u0631\u062C\u0649 \u0625\u062F\u062E\u0627\u0644 \u0631\u0642\u0645 \u0645\u0648\u0628\u0627\u064A\u0644 \u0645\u0635\u0631\u064A \u0635\u062D\u064A\u062D \u0645\u0643\u0648\u0646 \u0645\u0646 11 \u0631\u0642\u0645 (\u0645\u062B\u0627\u0644: 01000000001)."
            );
            return { handled: true, psid, step: session.step, action: "VALIDATION_ERROR", replySent: replySent3 };
          }
          session.customerPhone = phone;
          const next = promptNextMissingDetail(session);
          session.step = next.step;
          await messengerSessionStore.saveSessionAsync(session);
          const replySent2 = await dispatchReply(next.text, next.quickReplies);
          return { handled: true, psid, step: session.step, action: "DATA_COLLECTED", replySent: replySent2 };
        }
        if (session.step === "COLLECT_EVENT_NAME") {
          const evName = command.startsWith("EVENT:") ? command.slice(6).trim() : rawText;
          if (evName.length < 2) {
            const replySent3 = await dispatchReply("\u064A\u0631\u062C\u0649 \u062A\u0648\u0636\u064A\u062D \u0646\u0648\u0639 \u0627\u0644\u0645\u0646\u0627\u0633\u0628\u0629 (\u0645\u062B\u0627\u0644: \u0645\u0624\u062A\u0645\u0631\u060C \u062D\u0641\u0644\u060C \u0627\u062C\u062A\u0645\u0627\u0639).");
            return { handled: true, psid, step: session.step, action: "VALIDATION_ERROR", replySent: replySent3 };
          }
          session.eventName = evName;
          const next = promptNextMissingDetail(session);
          session.step = next.step;
          await messengerSessionStore.saveSessionAsync(session);
          const replySent2 = await dispatchReply(next.text, next.quickReplies);
          return { handled: true, psid, step: session.step, action: "DATA_COLLECTED", replySent: replySent2 };
        }
        if (session.step === "COLLECT_EVENT_DATE") {
          const parsedDate = parseExplicitDate(rawText);
          if (!parsedDate) {
            const replySent3 = await dispatchReply(
              "\u062A\u0627\u0631\u064A\u062E \u063A\u064A\u0631 \u0635\u0627\u0644\u062D. \u064A\u0631\u062C\u0649 \u0643\u062A\u0627\u0628\u0629 \u0627\u0644\u062A\u0627\u0631\u064A\u062E \u0635\u0631\u0627\u062D\u0629\u064B \u0628\u0635\u064A\u063A\u0629 YYYY-MM-DD \u0623\u0648 DD/MM/YYYY (\u0645\u062B\u0627\u0644: 2026-12-25)."
            );
            return { handled: true, psid, step: session.step, action: "VALIDATION_ERROR", replySent: replySent3 };
          }
          session.eventDate = parsedDate;
          const next = promptNextMissingDetail(session);
          session.step = next.step;
          await messengerSessionStore.saveSessionAsync(session);
          const replySent2 = await dispatchReply(next.text, next.quickReplies);
          return { handled: true, psid, step: session.step, action: "DATA_COLLECTED", replySent: replySent2 };
        }
        if (session.step === "COLLECT_DELIVERY_TIME") {
          const parsedTime = parseExplicitTime(rawText);
          if (!parsedTime) {
            const replySent3 = await dispatchReply(
              "\u064A\u0631\u062C\u0649 \u062A\u062D\u062F\u064A\u062F \u0633\u0627\u0639\u0629 \u0627\u0644\u062A\u0633\u0644\u064A\u0645 \u0628\u0648\u0636\u0648\u062D (\u0645\u062B\u0627\u0644: 14:00 \u0623\u0648 2 \u0638\u0647\u0631\u0627\u064B)."
            );
            return { handled: true, psid, step: session.step, action: "VALIDATION_ERROR", replySent: replySent3 };
          }
          session.deliveryTime = parsedTime;
          const next = promptNextMissingDetail(session);
          session.step = next.step;
          await messengerSessionStore.saveSessionAsync(session);
          const replySent2 = await dispatchReply(next.text, next.quickReplies);
          return { handled: true, psid, step: session.step, action: "DATA_COLLECTED", replySent: replySent2 };
        }
        if (session.step === "COLLECT_GOVERNORATE") {
          const gov = command.startsWith("GOV:") ? command.slice(4).trim() : rawText;
          if (gov.length < 2) {
            const replySent3 = await dispatchReply("\u064A\u0631\u062C\u0649 \u0625\u062F\u062E\u0627\u0644 \u0627\u0633\u0645 \u0627\u0644\u0645\u062D\u0627\u0641\u0638\u0629 \u0628\u0634\u0643\u0644 \u0635\u062D\u064A\u062D.");
            return { handled: true, psid, step: session.step, action: "VALIDATION_ERROR", replySent: replySent3 };
          }
          session.deliveryGovernorate = gov;
          const next = promptNextMissingDetail(session);
          session.step = next.step;
          await messengerSessionStore.saveSessionAsync(session);
          const replySent2 = await dispatchReply(next.text, next.quickReplies);
          return { handled: true, psid, step: session.step, action: "DATA_COLLECTED", replySent: replySent2 };
        }
        if (session.step === "COLLECT_ADDRESS") {
          if (rawText.length < 5) {
            const replySent3 = await dispatchReply("\u064A\u0631\u062C\u0649 \u0625\u062F\u062E\u0627\u0644 \u0639\u0646\u0648\u0627\u0646 \u0627\u0644\u062A\u0633\u0644\u064A\u0645 \u0627\u0644\u062A\u0641\u0635\u064A\u0644\u064A (5 \u0623\u062D\u0631\u0641 \u0639\u0644\u0649 \u0627\u0644\u0623\u0642\u0644).");
            return { handled: true, psid, step: session.step, action: "VALIDATION_ERROR", replySent: replySent3 };
          }
          session.deliveryAddress = rawText;
          const next = promptNextMissingDetail(session);
          session.step = next.step;
          await messengerSessionStore.saveSessionAsync(session);
          const replySent2 = await dispatchReply(next.text, next.quickReplies);
          return { handled: true, psid, step: session.step, action: "DATA_COLLECTED", replySent: replySent2 };
        }
        if (session.step === "COLLECT_NOTES") {
          if (command === "KEEP_NOTES") {
            session.notes = session.notes || "";
          } else {
            session.notes = command === "SKIP_NOTES" || /^(لا يوجد|تخطي|لا|skip|none)$/i.test(command) ? "" : rawText;
          }
          const summary = calculateMessengerCartPricing(session.items, meals);
          if (!summary.meetsMinimumOrder || !hasRequiredDeliveryDetails(session)) {
            const next = promptNextMissingDetail(session);
            session.step = next.step;
            await messengerSessionStore.saveSessionAsync(session);
            const replySent3 = await dispatchReply(next.text, next.quickReplies);
            return { handled: true, psid, step: session.step, action: "DATA_COLLECTED", replySent: replySent3 };
          }
          session.step = "AWAITING_CONFIRMATION";
          await messengerSessionStore.saveSessionAsync(session);
          const replySent2 = await dispatchReply(formatFinalSummaryMessage(session, summary), [
            { content_type: "text", title: "\u062A\u0623\u0643\u064A\u062F \u0627\u0644\u062D\u062C\u0632", payload: "CONFIRM_BOOKING" },
            { content_type: "text", title: "\u062A\u0639\u062F\u064A\u0644 \u0627\u0644\u0633\u0644\u0629", payload: "EDIT" },
            { content_type: "text", title: "\u062A\u0639\u062F\u064A\u0644 \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A", payload: "EDIT_DETAILS" },
            { content_type: "text", title: "\u0625\u0644\u063A\u0627\u0621 \u0627\u0644\u062D\u062C\u0632", payload: "CANCEL_BOOKING" }
          ]);
          return {
            handled: true,
            psid,
            step: session.step,
            action: "SUMMARY_SHOWN",
            totalDistributorPrice: summary.totalDistributorPrice,
            replySent: replySent2
          };
        }
        const fallbackWelcome = buildWelcomeCategoryReply(
          "\u0644\u0628\u062F\u0621 \u0627\u0644\u062D\u062C\u0632 \u0627\u062E\u062A\u0631 \u0627\u0644\u0642\u0633\u0645 \u0627\u0644\u0645\u0637\u0644\u0648\u0628 \u0623\u0648 \u0627\u0636\u063A\u0637 \u0639\u0644\u0649 \u0627\u0644\u0632\u0631 \u0623\u062F\u0646\u0627\u0647:"
        );
        const replySent = await dispatchReply(
          fallbackWelcome.text,
          [
            { content_type: "text", title: "\u0628\u062F\u0621 \u062D\u062C\u0632 \u062C\u062F\u064A\u062F", payload: "START_BOOKING" },
            ...fallbackWelcome.quickReplies
          ],
          true,
          fallbackWelcome.attachment
        );
        return {
          handled: true,
          psid,
          step: session.step,
          action: "GREETING",
          replySent
        };
      })();
      if (lastDeliveryFailed) {
        flowResult.deliveryFailed = true;
      }
      if (eventClaimed && eventKey && flowResult.action === "DB_ERROR") {
        await messengerSessionStore.releaseEventClaimAsync(psid, eventKey);
      }
      return flowResult;
    } catch (unexpectedErr) {
      if (eventClaimed && eventKey) {
        await messengerSessionStore.releaseEventClaimAsync(psid, eventKey);
      }
      throw unexpectedErr;
    } finally {
      await messengerSessionStore.releasePsidLockAsync(psidLock);
    }
  });
}

// src/server/messengerWebhook.ts
var messengerWebhookRouter = Router();
function getVerifyToken() {
  return (process.env.META_MESSENGER_VERIFY_TOKEN || "").trim();
}
function getAppSecret() {
  return (process.env.META_APP_SECRET || "").trim();
}
function timingSafeStringEqual(a, b) {
  const hashA = crypto3.createHash("sha256").update(a, "utf8").digest();
  const hashB = crypto3.createHash("sha256").update(b, "utf8").digest();
  return crypto3.timingSafeEqual(hashA, hashB);
}
function verifyMessengerWebhookSignature(rawBody, signatureHeader) {
  const appSecret = getAppSecret();
  if (!appSecret) {
    return { valid: false, reason: "META_APP_SECRET_NOT_CONFIGURED" };
  }
  if (!rawBody || rawBody.length === 0) {
    return { valid: false, reason: "EMPTY_RAW_BODY" };
  }
  if (!signatureHeader || typeof signatureHeader !== "string") {
    return { valid: false, reason: "MISSING_SIGNATURE_HEADER" };
  }
  const trimmed = signatureHeader.trim();
  if (!trimmed.startsWith("sha256=")) {
    return { valid: false, reason: "INVALID_SIGNATURE_FORMAT" };
  }
  const receivedHex = trimmed.slice("sha256=".length).trim();
  if (!/^[a-fA-F0-9]{64}$/.test(receivedHex)) {
    return { valid: false, reason: "INVALID_SIGNATURE_HEX" };
  }
  const expectedHex = crypto3.createHmac("sha256", appSecret).update(rawBody).digest("hex");
  const receivedBuf = Buffer.from(receivedHex.toLowerCase(), "utf8");
  const expectedBuf = Buffer.from(expectedHex.toLowerCase(), "utf8");
  if (receivedBuf.length !== expectedBuf.length) {
    return { valid: false, reason: "SIGNATURE_LENGTH_MISMATCH" };
  }
  const matched = crypto3.timingSafeEqual(receivedBuf, expectedBuf);
  return matched ? { valid: true } : { valid: false, reason: "SIGNATURE_MISMATCH" };
}
function extractSandboxTestOrderItems(event) {
  if (Array.isArray(event?.test_order?.items) && event.test_order.items.length > 0) {
    return event.test_order.items.map((it) => ({
      mealCode: String(it?.mealCode || it?.meal_code || ""),
      quantity: Number(it?.quantity || 0)
    }));
  }
  if (typeof event?.message?.text === "string" && /^TEST_BOOKING\s*:/i.test(event.message.text.trim())) {
    const text = event.message.text;
    const matchCodeFirst = text.match(/(Sale-\d{2})\s*(?:x|\*|×|:)\s*(\d+)/i);
    if (matchCodeFirst) {
      return [{ mealCode: matchCodeFirst[1], quantity: Number(matchCodeFirst[2]) }];
    }
    const matchQtyFirst = text.match(/(\d+)\s*(?:x|\*|×|وجبة|وجبات|بوكس)?\s*(Sale-\d{2})/i);
    if (matchQtyFirst) {
      return [{ mealCode: matchQtyFirst[2], quantity: Number(matchQtyFirst[1]) }];
    }
  }
  return null;
}
messengerWebhookRouter.get("/", (req, res) => {
  const expectedToken = getVerifyToken();
  if (!expectedToken) {
    console.warn("[Messenger Webhook] Verification rejected: META_MESSENGER_VERIFY_TOKEN is not configured.");
    res.status(503).json({
      ok: false,
      error: "Webhook verify token is not configured on server"
    });
    return;
  }
  const mode = typeof req.query["hub.mode"] === "string" ? req.query["hub.mode"] : "";
  const token = typeof req.query["hub.verify_token"] === "string" ? req.query["hub.verify_token"] : "";
  const challenge = typeof req.query["hub.challenge"] === "string" ? req.query["hub.challenge"] : "";
  if (!mode || !token) {
    res.status(400).json({
      ok: false,
      error: "Missing hub.mode or hub.verify_token query parameters"
    });
    return;
  }
  if (mode === "subscribe" && timingSafeStringEqual(token, expectedToken)) {
    console.log("[Messenger Webhook] Verification handshake succeeded.");
    res.status(200).type("text/plain").send(challenge);
    return;
  }
  console.warn("[Messenger Webhook] Verification handshake failed: invalid mode or verify token.");
  res.status(403).json({
    ok: false,
    error: "Verification token mismatch"
  });
});
messengerWebhookRouter.post("/", async (req, res) => {
  const rawBody = req.rawBody;
  const sigHeaderRaw = req.headers["x-hub-signature-256"];
  const signatureHeader = Array.isArray(sigHeaderRaw) ? sigHeaderRaw[0] : sigHeaderRaw;
  const sigResult = verifyMessengerWebhookSignature(rawBody, signatureHeader);
  if (!sigResult.valid) {
    const statusCode = sigResult.reason === "MISSING_SIGNATURE_HEADER" || sigResult.reason === "INVALID_SIGNATURE_FORMAT" || sigResult.reason === "INVALID_SIGNATURE_HEX" ? 401 : 403;
    console.warn(`[Messenger Webhook] Rejected POST event: ${sigResult.reason}`);
    res.status(statusCode).json({
      ok: false,
      error: "Invalid or missing X-Hub-Signature-256 signature",
      reason: sigResult.reason
    });
    return;
  }
  const rawBodyText = Buffer.isBuffer(rawBody) ? rawBody.toString("utf8") : String(rawBody || "");
  const body = req.body;
  if (!body || body.object !== "page") {
    res.status(200).type("text/plain").send("EVENT_RECEIVED");
    return;
  }
  let messageCount = 0;
  let postbackCount = 0;
  let standbyCount = 0;
  let handoverCount = 0;
  let otherCount = 0;
  if (Array.isArray(body.entry)) {
    for (const entry of body.entry) {
      const messagingList = Array.isArray(entry?.messaging) ? entry.messaging : [];
      for (const event of messagingList) {
        const senderId = typeof event?.sender?.id === "string" ? event.sender.id.trim() : "";
        if (isAllowedSyntheticTestUser(senderId) && containsForbiddenRealCustomerData(rawBodyText)) {
          console.warn("[Messenger Webhook] Blocked test booking containing non-synthetic or real customer data.");
          res.status(400).json({
            ok: false,
            status: "REJECTED",
            code: "REAL_CUSTOMER_DATA_FORBIDDEN",
            error: "Isolated test execution strictly rejects real customer data and requires synthetic test data only."
          });
          return;
        }
        const sandboxOrderItems = extractSandboxTestOrderItems(event);
        if (sandboxOrderItems && (isAllowedSyntheticTestUser(senderId) || event?.test_order)) {
          if (!isAllowedSyntheticTestUser(senderId) || containsForbiddenRealCustomerData(rawBodyText)) {
            console.warn("[Messenger Webhook] Blocked test booking containing non-synthetic or real customer data.");
            res.status(400).json({
              ok: false,
              status: "REJECTED",
              code: "REAL_CUSTOMER_DATA_FORBIDDEN",
              error: "Isolated test execution strictly rejects real customer data and requires a synthetic test_user_* sender."
            });
            return;
          }
          try {
            const inserted = insertIsolatedTestBooking({
              testUserId: senderId,
              items: sandboxOrderItems,
              rawGuardPayload: rawBodyText
            });
            const verifiedRecord = getIsolatedTestBookingById(inserted.booking_id);
            if (!verifiedRecord) {
              res.status(500).json({
                ok: false,
                status: "FAILED",
                error: "Isolated test INSERT verification failed"
              });
              return;
            }
            console.log(
              `[Messenger Webhook] Isolated test booking inserted: booking_id=${verifiedRecord.booking_id}, total_egp=${verifiedRecord.total_amount_egp}`
            );
            res.status(200).json({
              ok: true,
              status: "SUCCESS",
              event: "EVENT_RECEIVED",
              environment: verifiedRecord.environment,
              table: verifiedRecord.table,
              production_untouched: true,
              booking_id: verifiedRecord.booking_id,
              test_user_id: verifiedRecord.test_user_id,
              items: verifiedRecord.items,
              total_meals: verifiedRecord.total_meals,
              total_amount_egp: verifiedRecord.total_amount_egp,
              currency: verifiedRecord.currency,
              inserted_at: verifiedRecord.inserted_at
            });
            return;
          } catch (err) {
            const message = String(err?.message || "INVALID_TEST_BOOKING");
            const isRealDataBlocked = message.startsWith("REAL_CUSTOMER_DATA_FORBIDDEN");
            res.status(400).json({
              ok: false,
              status: "REJECTED",
              code: isRealDataBlocked ? "REAL_CUSTOMER_DATA_FORBIDDEN" : "INVALID_TEST_ORDER",
              error: message
            });
            return;
          }
        }
        if (event?.pass_thread_control && senderId) {
          handoverCount++;
          await handleMessengerHandoverEvent({
            psid: senderId,
            type: "pass_thread_control",
            newOwnerAppId: event.pass_thread_control?.new_owner_app_id ? String(event.pass_thread_control.new_owner_app_id) : void 0,
            previousOwnerAppId: event.pass_thread_control?.previous_owner_app_id ? String(event.pass_thread_control.previous_owner_app_id) : void 0,
            metadata: typeof event.pass_thread_control?.metadata === "string" ? event.pass_thread_control.metadata : void 0
          });
          continue;
        }
        if (event?.take_thread_control && senderId) {
          handoverCount++;
          await handleMessengerHandoverEvent({
            psid: senderId,
            type: "take_thread_control",
            newOwnerAppId: event.take_thread_control?.new_owner_app_id ? String(event.take_thread_control.new_owner_app_id) : void 0,
            previousOwnerAppId: event.take_thread_control?.previous_owner_app_id ? String(event.take_thread_control.previous_owner_app_id) : void 0,
            metadata: typeof event.take_thread_control?.metadata === "string" ? event.take_thread_control.metadata : void 0
          });
          continue;
        }
        if (event?.message && !event.message.is_echo && senderId) {
          messageCount++;
          const eventKey = typeof event.message.mid === "string" && event.message.mid.trim() ? `mid:${event.message.mid.trim()}` : `msg:${senderId}:${event.timestamp || ""}:${event.message.text || ""}`;
          await processMessengerEvent({
            psid: senderId,
            eventKey,
            channel: "messaging",
            text: typeof event.message.text === "string" ? event.message.text : "",
            payload: typeof event.message?.quick_reply?.payload === "string" ? event.message.quick_reply.payload : void 0,
            timestamp: typeof event.timestamp === "number" ? event.timestamp : void 0
          });
        } else if (event?.postback && senderId) {
          postbackCount++;
          const payloadStr = typeof event.postback.payload === "string" ? event.postback.payload : "";
          const eventKey = `postback:${senderId}:${event.timestamp || ""}:${payloadStr}`;
          await processMessengerEvent({
            psid: senderId,
            eventKey,
            channel: "messaging",
            text: typeof event.postback.title === "string" ? event.postback.title : payloadStr,
            payload: payloadStr,
            timestamp: typeof event.timestamp === "number" ? event.timestamp : void 0
          });
        } else {
          otherCount++;
        }
      }
      const standbyList = Array.isArray(entry?.standby) ? entry.standby : [];
      for (const event of standbyList) {
        const senderId = typeof event?.sender?.id === "string" ? event.sender.id.trim() : "";
        if (!senderId) {
          otherCount++;
          continue;
        }
        if (event?.message && !event.message.is_echo) {
          standbyCount++;
          const eventKey = typeof event.message.mid === "string" && event.message.mid.trim() ? `mid:${event.message.mid.trim()}` : `standby:${senderId}:${event.timestamp || ""}:${event.message.text || ""}`;
          await processMessengerEvent({
            psid: senderId,
            eventKey,
            channel: "standby",
            text: typeof event.message.text === "string" ? event.message.text : "",
            payload: typeof event.message?.quick_reply?.payload === "string" ? event.message.quick_reply.payload : void 0,
            timestamp: typeof event.timestamp === "number" ? event.timestamp : void 0
          });
        } else if (event?.postback) {
          standbyCount++;
          const payloadStr = typeof event.postback.payload === "string" ? event.postback.payload : "";
          const eventKey = `standby_postback:${senderId}:${event.timestamp || ""}:${payloadStr}`;
          await processMessengerEvent({
            psid: senderId,
            eventKey,
            channel: "standby",
            text: typeof event.postback.title === "string" ? event.postback.title : payloadStr,
            payload: payloadStr,
            timestamp: typeof event.timestamp === "number" ? event.timestamp : void 0
          });
        } else {
          otherCount++;
        }
      }
    }
  }
  console.log(
    `[Messenger Webhook] Verified page event received (messages=${messageCount}, postbacks=${postbackCount}, standby=${standbyCount}, handovers=${handoverCount}, other=${otherCount}).`
  );
  res.status(200).type("text/plain").send("EVENT_RECEIVED");
});

// src/server/menuPdfGenerator.ts
function escapeHtml(value) {
  return String(value ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}
function generateMenuPdfHtml(meals, autoPrint = false) {
  const activeMeals = meals.filter((m) => m.isActive).sort((a, b) => a.code.localeCompare(b.code, void 0, { numeric: true }));
  const missingImageCodes = activeMeals.filter((m) => !m.image || !m.image.trim()).map((m) => m.code);
  const cardsHtml = activeMeals.map((m) => {
    const codeEsc = escapeHtml(m.code);
    const imageUrl = (m.image || "").trim();
    const ingredientsItems = m.ingredients.split("+").map((part) => part.trim()).filter(Boolean).map((part) => `<li>${escapeHtml(part)}</li>`).join("");
    const mediaHtml = imageUrl ? `<img src="${escapeHtml(imageUrl)}" alt="\u0648\u062C\u0628\u0629 ${codeEsc}" class="meal-img" loading="eager" decoding="async" referrerpolicy="no-referrer" />` : `<div class="meal-img-missing">
            <span class="missing-code">${codeEsc}</span>
            <span class="missing-text">\u062A\u0646\u0628\u064A\u0647 \u0644\u0644\u0625\u062F\u0627\u0631\u0629: \u064A\u0646\u0642\u0635 \u0647\u0630\u0627 \u0627\u0644\u0639\u0631\u0636 \u0635\u0648\u0631\u0629 \u0645\u0639\u062A\u0645\u062F\u0629</span>
          </div>`;
    return `
        <article class="meal-card">
          <div class="meal-media">
            ${mediaHtml}
          </div>
          <div class="meal-body">
            <div class="meal-header-row">
              <span class="meal-code">${codeEsc}</span>
              <div class="meal-price-box">
                <span class="meal-price-label">\u0633\u0639\u0631 \u0627\u0644\u0645\u0648\u0632\u0639</span>
                <span class="meal-price">${Number(m.distributorPrice)} <small>\u062C\u0646\u064A\u0647 \u0645\u0635\u0631\u064A</small></span>
              </div>
            </div>
            <ul class="meal-ingredients">
              ${ingredientsItems}
            </ul>
            <div class="meal-meta">
              \u0627\u0644\u062A\u0639\u0628\u0626\u0629: \u0627\u0644\u0639\u0644\u0628\u0629 \u0627\u0644\u0628\u064A\u0636\u0627\u0621 \u0627\u0644\u0631\u0633\u0645\u064A\u0629 \u0627\u0644\u0645\u0639\u062A\u0645\u062F\u0629 \u2022 \u0627\u0644\u0623\u0633\u0639\u0627\u0631 \u0628\u0627\u0644\u062C\u0646\u064A\u0647 \u0627\u0644\u0645\u0635\u0631\u064A
            </div>
          </div>
        </article>`;
  }).join("");
  const missingAlertHtml = missingImageCodes.length > 0 ? `<div class="missing-alert" role="alert">
          <strong>\u062A\u0646\u0628\u064A\u0647 \u0644\u0644\u0625\u062F\u0627\u0631\u0629:</strong> \u062A\u0648\u062C\u062F \u0639\u0631\u0648\u0636 \u0644\u0627 \u062A\u062D\u062A\u0648\u064A \u0639\u0644\u0649 \u0635\u0648\u0631\u0629 \u0645\u0631\u062A\u0628\u0637\u0629 \u0641\u064A \u0627\u0644\u0645\u0648\u0642\u0639 \u0648\u0644\u0646 \u064A\u062A\u0645 \u0627\u0633\u062A\u0628\u062F\u0627\u0644\u0647\u0627 \u0628\u0635\u0648\u0631 \u063A\u064A\u0631 \u0645\u0637\u0627\u0628\u0642\u0629:
          <span dir="ltr">${escapeHtml(missingImageCodes.join(", "))}</span>
        </div>` : "";
  return `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>C\xC9L\xC8BRE Catering \u2013 \u0642\u0627\u0626\u0645\u0629 \u0627\u0644\u0648\u062C\u0628\u0627\u062A \u0648\u0627\u0644\u0639\u0631\u0648\u0636</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700;800;900&family=Playfair+Display:wght@700;900&display=swap" rel="stylesheet">
  <style>
    :root {
      --burgundy: #7A0C2E;
      --burgundy-dark: #560820;
      --gold: #C59B27;
      --gold-dark: #9A7718;
      --gold-light: #DFC066;
      --cream: #FAF8F5;
      --cream-soft: #FDFBF7;
      --border: #E5D7B7;
      --text: #1E293B;
      --muted: #64748B;
    }

    @page {
      size: A4 portrait;
      margin: 12mm 10mm;
    }

    * {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }

    body {
      font-family: 'Cairo', system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      background: var(--cream);
      color: var(--text);
      direction: rtl;
      text-align: right;
      line-height: 1.5;
      padding: 20px 14px 40px;
    }

    .no-print-toolbar {
      max-width: 860px;
      margin: 0 auto 18px;
      position: sticky;
      top: 10px;
      z-index: 100;
      background: linear-gradient(90deg, var(--burgundy-dark), var(--burgundy));
      color: #ffffff;
      padding: 12px 18px;
      border-radius: 14px;
      border: 1px solid rgba(223, 192, 102, 0.45);
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      box-shadow: 0 8px 20px rgba(86, 8, 32, 0.22);
    }

    .toolbar-title {
      font-size: 14px;
      font-weight: 800;
    }

    .print-btn {
      background: var(--gold);
      color: #1e293b;
      border: none;
      padding: 8px 18px;
      border-radius: 10px;
      font-weight: 900;
      font-size: 13px;
      cursor: pointer;
      font-family: inherit;
      transition: background 0.2s;
    }

    .print-btn:hover {
      background: var(--gold-light);
    }

    .catalog {
      max-width: 860px;
      margin: 0 auto;
      background: #ffffff;
      border: 1.5px solid var(--border);
      border-radius: 24px;
      padding: 30px 28px;
      box-shadow: 0 12px 32px rgba(86, 8, 32, 0.06);
    }

    .catalog-header {
      text-align: center;
      padding: 12px 16px 24px;
      margin-bottom: 24px;
      border-bottom: 2px solid var(--gold);
      background: radial-gradient(circle at top center, #FDFBF7 0%, #FFFFFF 70%);
      border-radius: 18px 18px 0 0;
      break-inside: avoid;
      page-break-inside: avoid;
    }

    .brand-plate-wrap {
      width: 148px;
      height: 148px;
      margin: 0 auto 14px;
      border-radius: 9999px;
      overflow: hidden;
      background: var(--cream);
      border: 2px solid var(--border);
      box-shadow: 0 6px 18px rgba(122, 12, 46, 0.09);
      display: flex;
      align-items: center;
      justify-content: center;
    }

    .brand-plate-logo {
      width: 100%;
      height: 100%;
      object-fit: contain;
      display: block;
    }

    .catalog-title {
      font-size: 26px;
      font-weight: 900;
      color: var(--burgundy);
      letter-spacing: 0.2px;
      line-height: 1.3;
    }

    .catalog-slogan {
      font-size: 16px;
      font-weight: 800;
      color: var(--gold-dark);
      margin-top: 4px;
    }

    .catalog-subtitle {
      font-size: 13px;
      font-weight: 600;
      color: var(--muted);
      margin-top: 6px;
    }

    .contact-bar {
      display: flex;
      flex-wrap: wrap;
      justify-content: center;
      gap: 10px 22px;
      background: var(--cream);
      border: 1px solid var(--border);
      border-radius: 12px;
      padding: 9px 14px;
      margin-top: 16px;
      font-size: 12px;
      font-weight: 700;
      color: #334155;
    }

    .contact-bar strong {
      color: var(--burgundy);
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 12.5px;
    }

    .missing-alert {
      background: #FFFBEB;
      border: 1.5px solid #F59E0B;
      color: #92400E;
      border-radius: 12px;
      padding: 10px 14px;
      margin-bottom: 18px;
      font-size: 12px;
      line-height: 1.6;
      break-inside: avoid;
    }

    .section-bar {
      background: linear-gradient(90deg, var(--burgundy-dark), var(--burgundy));
      color: #ffffff;
      padding: 10px 18px;
      border-radius: 12px;
      margin-bottom: 16px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      break-after: avoid;
      page-break-after: avoid;
    }

    .section-bar h2 {
      font-size: 16px;
      font-weight: 800;
    }

    .section-badge {
      background: var(--gold);
      color: #1E293B;
      padding: 3px 12px;
      border-radius: 9999px;
      font-size: 11.5px;
      font-weight: 900;
      white-space: nowrap;
    }

    .meals-list {
      display: flex;
      flex-direction: column;
      gap: 12px;
    }

    .meal-card {
      display: grid;
      grid-template-columns: 204px minmax(0, 1fr);
      gap: 16px;
      align-items: center;
      background: var(--cream-soft);
      border: 1.25px solid var(--border);
      border-radius: 16px;
      padding: 12px;
      break-inside: avoid;
      page-break-inside: avoid;
    }

    .meal-media {
      width: 204px;
      aspect-ratio: 4 / 3;
      border-radius: 12px;
      overflow: hidden;
      background: #F4EFE4;
      border: 1px solid #DFD2B5;
      flex-shrink: 0;
    }

    .meal-img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      object-position: center;
      display: block;
    }

    .meal-img-missing {
      width: 100%;
      height: 100%;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      text-align: center;
      padding: 10px;
      background: #FFFBEB;
      color: #92400E;
    }

    .missing-code {
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-weight: 900;
      font-size: 14px;
      color: var(--burgundy);
      margin-bottom: 4px;
    }

    .missing-text {
      font-size: 10.5px;
      font-weight: 700;
      line-height: 1.4;
    }

    .meal-body {
      min-width: 0;
      display: flex;
      flex-direction: column;
      gap: 8px;
    }

    .meal-header-row {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      border-bottom: 1px solid #EBDDC3;
      padding-bottom: 7px;
    }

    .meal-code {
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-weight: 900;
      font-size: 14px;
      color: var(--burgundy);
      background: #FFFFFF;
      border: 1.5px solid var(--gold);
      padding: 2px 12px;
      border-radius: 8px;
      letter-spacing: 0.3px;
    }

    .meal-price-box {
      display: inline-flex;
      align-items: baseline;
      gap: 6px;
      background: #FFFFFF;
      border: 1px solid #E5D7B7;
      border-radius: 10px;
      padding: 3px 12px;
    }

    .meal-price-label {
      font-size: 10.5px;
      font-weight: 700;
      color: var(--muted);
    }

    .meal-price {
      font-size: 19px;
      font-weight: 900;
      color: var(--burgundy);
      white-space: nowrap;
    }

    .meal-price small {
      font-size: 11px;
      font-weight: 800;
      color: var(--gold-dark);
    }

    .meal-ingredients {
      list-style: none;
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 4px 14px;
      font-size: 12px;
      font-weight: 700;
      color: var(--text);
      line-height: 1.55;
    }

    .meal-ingredients li {
      position: relative;
      padding-right: 12px;
      word-break: break-word;
    }

    .meal-ingredients li::before {
      content: '';
      position: absolute;
      right: 0;
      top: 0.58em;
      width: 5px;
      height: 5px;
      border-radius: 9999px;
      background: var(--gold);
    }

    .meal-meta {
      font-size: 10.5px;
      font-weight: 600;
      color: var(--muted);
      padding-top: 4px;
      border-top: 1px dashed #DFD2B5;
    }

    .policy-box {
      margin-top: 22px;
      background: var(--cream);
      border: 1.5px solid var(--gold);
      border-radius: 16px;
      padding: 14px 18px;
      break-inside: avoid;
      page-break-inside: avoid;
    }

    .policy-box h3 {
      font-size: 14px;
      font-weight: 900;
      color: var(--burgundy);
      margin-bottom: 6px;
    }

    .policy-box ul {
      padding-right: 18px;
      font-size: 11.5px;
      color: #334155;
      line-height: 1.75;
    }

    .catalog-footer {
      margin-top: 20px;
      padding-top: 14px;
      border-top: 1px solid #E5D7B7;
      text-align: center;
      font-size: 11.5px;
      color: var(--muted);
      break-inside: avoid;
      page-break-inside: avoid;
    }

    .catalog-footer strong {
      color: var(--burgundy);
    }

    .social-row {
      margin-top: 4px;
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 11px;
      font-weight: 700;
      color: var(--gold-dark);
      direction: ltr;
    }

    @media (max-width: 620px) {
      body {
        padding: 10px 8px 28px;
      }
      .catalog {
        padding: 18px 14px;
        border-radius: 16px;
      }
      .brand-plate-wrap {
        width: 120px;
        height: 120px;
      }
      .catalog-title {
        font-size: 20px;
      }
      .meal-card {
        grid-template-columns: 1fr;
        gap: 12px;
      }
      .meal-media {
        width: 100%;
      }
      .meal-ingredients {
        grid-template-columns: 1fr;
      }
    }

    @media print {
      body {
        background: #ffffff !important;
        padding: 0 !important;
      }
      .no-print-toolbar,
      .no-print {
        display: none !important;
      }
      .catalog {
        max-width: 100% !important;
        border: none !important;
        box-shadow: none !important;
        border-radius: 0 !important;
        padding: 0 !important;
      }
      .catalog-header {
        padding: 4px 0 14px;
        margin-bottom: 14px;
        background: #ffffff !important;
      }
      .brand-plate-wrap {
        width: 118px;
        height: 118px;
        margin-bottom: 8px;
        box-shadow: none;
      }
      .catalog-title {
        font-size: 22px;
      }
      .meals-list {
        gap: 9px;
      }
      .meal-card {
        grid-template-columns: 168px minmax(0, 1fr);
        gap: 12px;
        padding: 9px;
        border-radius: 12px;
        background: #FDFBF7 !important;
        border: 1px solid #D5C5A0 !important;
      }
      .meal-media {
        width: 168px;
      }
      .meal-ingredients {
        font-size: 11px;
        gap: 2px 10px;
      }
      .meal-price {
        font-size: 16px;
      }
    }
  </style>
</head>
<body>

  <div class="no-print-toolbar">
    <span class="toolbar-title">C\xC9L\xC8BRE Catering \u2013 \u0643\u062A\u0627\u0644\u0648\u062C \u0627\u0644\u0648\u062C\u0628\u0627\u062A \u0627\u0644\u0631\u0633\u0645\u064A (PDF)</span>
    <button class="print-btn" onclick="window.print()">\u0637\u0628\u0627\u0639\u0629 / \u062D\u0641\u0638 \u0628\u062A\u0646\u0633\u064A\u0642 PDF</button>
  </div>

  <main class="catalog">
    <header class="catalog-header">
      <div class="brand-plate-wrap">
        <img
          src="${escapeHtml(CELEBRE_CONFIG.logoUrl)}"
          alt="\u0634\u0639\u0627\u0631 C\xC9L\xC8BRE \u0639\u0644\u0649 \u0627\u0644\u0637\u0628\u0642 \u0627\u0644\u0635\u064A\u0646\u064A \u0627\u0644\u0623\u0628\u064A\u0636 \u0627\u0644\u0645\u0639\u062A\u0645\u062F"
          class="brand-plate-logo"
          referrerpolicy="no-referrer"
        />
      </div>
      <h1 class="catalog-title">C\xC9L\xC8BRE Catering \u2013 \u0642\u0627\u0626\u0645\u0629 \u0627\u0644\u0648\u062C\u0628\u0627\u062A \u0648\u0627\u0644\u0639\u0631\u0648\u0636</h1>
      <p class="catalog-slogan">\xAB\u0643\u0644 \u0645\u0646\u0627\u0633\u0628\u0629.. \u0623\u062D\u0644\u0649 \u0645\u0639 \u0633\u064A\u0644\u064A\u0628\u0631\u064A\xBB</p>
      <p class="catalog-subtitle">\u0627\u0644\u0643\u062A\u0627\u0644\u0648\u062C \u0627\u0644\u0631\u0633\u0645\u064A \u0627\u0644\u0645\u0639\u062A\u0645\u062F \u0644\u062E\u062F\u0645\u0627\u062A \u0643\u0627\u062A\u0631\u064A\u0646\u062C \u0627\u0644\u0645\u0646\u0627\u0633\u0628\u0627\u062A \u0648\u0627\u0644\u0623\u0641\u0631\u0627\u062D \u2014 \u062C\u0645\u064A\u0639 \u0627\u0644\u0623\u0633\u0639\u0627\u0631 \u0628\u0627\u0644\u062C\u0646\u064A\u0647 \u0627\u0644\u0645\u0635\u0631\u064A</p>

      <div class="contact-bar">
        <div>\u0627\u0644\u062E\u0637 \u0627\u0644\u0633\u0627\u062E\u0646: <strong dir="ltr">${escapeHtml(CELEBRE_CONFIG.hotline)}</strong></div>
        <div>\u0627\u0644\u0645\u0648\u0642\u0639 \u0627\u0644\u0631\u0633\u0645\u064A: <strong dir="ltr">${escapeHtml(CELEBRE_CONFIG.domain)}</strong></div>
        <div>\u0648\u0627\u062A\u0633\u0627\u0628: <strong dir="ltr">+20 128 448 4868</strong></div>
      </div>
    </header>

    ${missingAlertHtml}

    <div class="section-bar">
      <h2>\u0627\u0644\u0639\u0631\u0648\u0636 \u0627\u0644\u0631\u0633\u0645\u064A\u0629 \u0627\u0644\u0645\u0639\u062A\u0645\u062F\u0629 (${activeMeals[0]?.code || "Sale-01"} \u0625\u0644\u0649 ${activeMeals[activeMeals.length - 1]?.code || "Sale-20"})</h2>
      <span class="section-badge">${activeMeals.length} \u0639\u0631\u0636\u064B\u0627 \u2022 \u0628\u0627\u0644\u062C\u0646\u064A\u0647 \u0627\u0644\u0645\u0635\u0631\u064A</span>
    </div>

    <section class="meals-list" aria-label="\u0642\u0627\u0626\u0645\u0629 \u0627\u0644\u0648\u062C\u0628\u0627\u062A \u0648\u0627\u0644\u0639\u0631\u0648\u0636">
      ${cardsHtml}
    </section>

    <section class="policy-box">
      <h3>\u0625\u0631\u0634\u0627\u062F\u0627\u062A \u0627\u0644\u0637\u0644\u0628 \u0648\u062A\u0639\u062F\u064A\u0644 \u0627\u0644\u0645\u0634\u0631\u0648\u0628\u0627\u062A</h3>
      <ul>
        <li><strong>\u0627\u0644\u0623\u0633\u0639\u0627\u0631 \u0627\u0644\u0645\u0639\u0644\u0646\u0629:</strong> \u062C\u0645\u064A\u0639 \u0627\u0644\u0623\u0633\u0639\u0627\u0631 \u0627\u0644\u0638\u0627\u0647\u0631\u0629 \u0647\u064A <strong>\u0623\u0633\u0639\u0627\u0631 \u0627\u0644\u0645\u0648\u0632\u0639 \u0627\u0644\u0631\u0633\u0645\u064A\u0629 \u0628\u0627\u0644\u062C\u0646\u064A\u0647 \u0627\u0644\u0645\u0635\u0631\u064A</strong>.</li>
        <li><strong>\u062A\u0639\u062F\u064A\u0644 \u0627\u0644\u0645\u0634\u0631\u0648\u0628\u0627\u062A:</strong> \u062D\u0630\u0641 \u0627\u0644\u0639\u0635\u064A\u0631 \u062F\u0648\u0646 \u0628\u062F\u064A\u0644 \u064A\u062E\u0635\u0645 <strong>5 \u062C\u0646\u064A\u0647 \u0645\u0635\u0631\u064A</strong> \u0645\u0646 \u0633\u0639\u0631 \u0627\u0644\u0648\u062C\u0628\u0629\u060C \u0648\u0627\u0633\u062A\u0628\u062F\u0627\u0644 \u0627\u0644\u0639\u0635\u064A\u0631 \u0628\u0643\u0627\u0646\u0632 \u064A\u0636\u064A\u0641 <strong>12 \u062C\u0646\u064A\u0647 \u0645\u0635\u0631\u064A</strong> \u0635\u0627\u0641\u064A \u0644\u0643\u0644 \u0648\u062C\u0628\u0629.</li>
        <li><strong>\u0627\u0644\u062A\u0639\u0628\u0626\u0629 \u0648\u0627\u0644\u062C\u0648\u062F\u0629:</strong> \u062A\u064F\u0639\u0628\u0623 \u0627\u0644\u0648\u062C\u0628\u0627\u062A \u0641\u064A \u0627\u0644\u0639\u0644\u0628\u0629 \u0627\u0644\u0628\u064A\u0636\u0627\u0621 \u0627\u0644\u0631\u0633\u0645\u064A\u0629 \u0627\u0644\u0645\u0639\u062A\u0645\u062F\u0629 \u0645\u0646 C\xC9L\xC8BRE \u0645\u0639 \u0627\u0644\u0627\u0644\u062A\u0632\u0627\u0645 \u0627\u0644\u062D\u0631\u0641\u064A \u0628\u0627\u0644\u0645\u0643\u0648\u0646\u0627\u062A \u0627\u0644\u0645\u0630\u0643\u0648\u0631\u0629 \u0644\u0643\u0644 \u0643\u0648\u062F.</li>
      </ul>
    </section>

    <footer class="catalog-footer">
      <p><strong>C\xC9L\xC8BRE CATERING</strong> \u2014 \u062C\u0645\u064A\u0639 \u0627\u0644\u062D\u0642\u0648\u0642 \u0645\u062D\u0641\u0648\u0638\u0629</p>
      <p class="social-row">FB: celebre.catering \u2022 TT: @celebre.catering \u2022 IG: celebre.catering</p>
      <p style="font-size: 10px; margin-top: 4px;">
        \u062A\u0627\u0631\u064A\u062E \u0627\u0644\u0625\u0635\u062F\u0627\u0631: ${(/* @__PURE__ */ new Date()).toLocaleDateString("ar-EG", { year: "numeric", month: "long", day: "numeric" })}
      </p>
    </footer>
  </main>

  ${autoPrint ? '<script>window.addEventListener("load", () => { setTimeout(() => window.print(), 350); });</script>' : ""}
</body>
</html>`;
}

// src/server/bookingPdfGenerator.ts
function escapeHtml2(value) {
  return String(value ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}
var BOOKING_STAGE_LABELS = {
  INITIAL: "\u062D\u062C\u0632 \u0645\u0628\u062F\u0626\u064A",
  PENDING_CONFIRMATION: "\u0642\u064A\u062F \u0627\u0644\u0645\u0631\u0627\u062C\u0639\u0629",
  CONFIRMED: "\u0645\u0624\u0643\u062F \u0648\u0645\u0633\u062F\u062F \u0627\u0644\u0639\u0631\u0628\u0648\u0646",
  IN_PRODUCTION: "\u0642\u064A\u062F \u0627\u0644\u062A\u062C\u0647\u064A\u0632 \u0628\u0627\u0644\u0645\u0635\u0646\u0639",
  READY_FOR_DELIVERY: "\u062C\u0627\u0647\u0632 \u0644\u0644\u0634\u062D\u0646 \u0648\u0627\u0644\u062A\u0633\u0644\u064A\u0645",
  DELIVERED: "\u062A\u0645 \u0627\u0644\u062A\u0633\u0644\u064A\u0645 \u0628\u0646\u062C\u0627\u062D",
  COMPLETED: "\u0645\u0643\u062A\u0645\u0644",
  CANCELLED: "\u0645\u0644\u063A\u064A"
};
function generateBookingPdfHtml(booking, autoPrint = false) {
  const verifiedPaid = booking.paidAmount || 0;
  const total = booking.totalDistributorPrice || 0;
  const remaining = Math.max(0, total - verifiedPaid);
  const stageLabel = BOOKING_STAGE_LABELS[booking.status] || booking.status;
  const itemsRows = (booking.items || []).map((it, idx) => {
    let drinkText = "\u0639\u0635\u064A\u0631 \u062C\u0647\u064A\u0646\u0629 \u0627\u0644\u0642\u064A\u0627\u0633\u064A";
    if (it.orientalSweetOption === "replace_juice") {
      drinkText = "\u0627\u0644\u0639\u0635\u064A\u0631 \u0645\u0633\u062A\u0628\u062F\u0644 \u0628\u0642\u0637\u0639\u0629 \u0634\u0631\u0642\u064A";
    } else if (it.drinkOption === "pepsi") {
      drinkText = "\u0627\u0633\u062A\u0628\u062F\u0627\u0644 \u0627\u0644\u0639\u0635\u064A\u0631 \u0628\u0643\u0627\u0646\u0632 (+12 \u062C)";
    } else if (it.drinkOption === "no_juice") {
      drinkText = "\u0628\u062F\u0648\u0646 \u0639\u0635\u064A\u0631 (-5 \u062C)";
    }
    let sweetText = "\u2014";
    if (it.orientalSweetOption === "add_with_juice") {
      sweetText = "\u0625\u0636\u0627\u0641\u0629 \u0642\u0637\u0639\u0629 \u0634\u0631\u0642\u064A \u0645\u0639 \u0627\u0644\u0639\u0635\u064A\u0631 (+20 \u062C)";
    } else if (it.orientalSweetOption === "replace_juice") {
      sweetText = "\u0627\u0633\u062A\u0628\u062F\u0627\u0644 \u0627\u0644\u0639\u0635\u064A\u0631 \u0628\u0642\u0637\u0639\u0629 \u0634\u0631\u0642\u064A (+15 \u062C)";
    }
    const unitPrice = it.unitDistributorPrice || Math.round(it.totalDistributorPrice / (it.quantity || 1));
    return `
      <tr>
        <td style="text-align: center; font-weight: bold; color: #7A0C2E;">${idx + 1}</td>
        <td>
          <div style="font-weight: 800; color: #1e293b; font-size: 11.5px;">${escapeHtml2(it.mealName)}</div>
          <div style="font-size: 9.5px; color: #64748b; line-height: 1.3; margin-top: 2px;">${escapeHtml2(it.ingredients)}</div>
        </td>
        <td style="text-align: center;">
          <span style="display: inline-block; padding: 2px 8px; background: #FAF8F5; border: 1px solid #E2D5BA; border-radius: 6px; font-weight: 800; font-size: 11px; color: #7A0C2E;">
            ${it.quantity} \u0628\u0648\u0643\u0633
          </span>
        </td>
        <td style="font-size: 10px; color: #334155;">${drinkText}</td>
        <td style="font-size: 10px; color: ${it.orientalSweetOption && it.orientalSweetOption !== "none" ? "#7A0C2E; font-weight: bold;" : "#94a3b8;"}">${sweetText}</td>
        <td style="text-align: center; font-size: 11px; font-weight: 700; color: #334155;">${unitPrice.toLocaleString("en-US")} \u062C</td>
        <td style="text-align: center; font-size: 11.5px; font-weight: 900; color: #7A0C2E;">${it.totalDistributorPrice.toLocaleString("en-US")} \u062C</td>
      </tr>
    `;
  }).join("");
  return `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>\u0625\u0634\u0639\u0627\u0631 \u062D\u062C\u0632 \u0645\u0639\u062A\u0645\u062F \u0648\u0645\u0633\u062F\u062F \u0627\u0644\u0639\u0631\u0628\u0648\u0646 | ${booking.bookingCode} | C\xC9L\xC8BRE CATERING</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700;800;900&family=Playfair+Display:wght@700;900&display=swap" rel="stylesheet">
  <style>
    :root {
      --burgundy: #7A0C2E;
      --burgundy-dark: #560820;
      --gold: #C59B27;
      --gold-dark: #9A7718;
      --gold-light: #DFC066;
      --cream: #FAF8F5;
      --border: #E8DCC0;
    }
    * {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
    }
    body {
      font-family: 'Cairo', system-ui, -apple-system, sans-serif;
      background-color: #f1f5f9;
      color: #1e293b;
      direction: rtl;
      text-align: right;
      padding: 16px;
      font-size: 11px;
    }
    .page-a4 {
      width: 210mm;
      min-height: 297mm;
      max-height: 297mm;
      margin: 0 auto;
      background: #ffffff;
      border: 2px solid var(--gold);
      border-radius: 12px;
      padding: 8.5mm 11mm;
      box-shadow: 0 10px 25px rgba(0,0,0,0.06);
      position: relative;
      overflow: hidden;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
    }
    .policy-banner {
      background: #fffbeb;
      border: 1.5px solid #d97706;
      color: #78350f;
      border-radius: 7px;
      padding: 4px 10px;
      margin-bottom: 6px;
      text-align: center;
      font-size: 10.5px;
      font-weight: 800;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
    }
    .no-print {
      max-width: 210mm;
      margin: 0 auto 12px auto;
      background: white;
      padding: 10px 16px;
      border-radius: 8px;
      border: 1px solid var(--border);
      display: flex;
      align-items: center;
      justify-content: space-between;
      box-shadow: 0 2px 8px rgba(0,0,0,0.04);
    }
    .btn {
      padding: 6px 14px;
      border-radius: 6px;
      font-family: 'Cairo', sans-serif;
      font-weight: 700;
      font-size: 11px;
      cursor: pointer;
      text-decoration: none;
      display: inline-flex;
      align-items: center;
      gap: 6px;
    }
    .btn-gold {
      background: var(--gold);
      color: white;
      border: none;
    }
    .btn-gold:hover {
      background: var(--gold-dark);
    }
    .btn-outline {
      background: transparent;
      border: 1px solid var(--border);
      color: #475569;
    }
    .btn-outline:hover {
      background: #f8fafc;
    }

    /* Header */
    .header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      border-bottom: 2px solid var(--gold);
      padding-bottom: 8px;
      margin-bottom: 8px;
    }
    .brand-title {
      font-family: 'Playfair Display', serif;
      font-size: 19px;
      font-weight: 900;
      color: var(--burgundy-dark);
      letter-spacing: 0.5px;
    }
    .brand-sub {
      font-size: 10px;
      font-weight: 700;
      color: var(--gold-dark);
    }
    .badge-confirmed {
      background: #ecfdf5;
      color: #047857;
      border: 1.5px solid #10b981;
      padding: 4px 10px;
      border-radius: 8px;
      font-weight: 800;
      font-size: 11px;
      text-align: center;
    }
    .booking-number {
      font-family: monospace;
      font-size: 13px;
      font-weight: 900;
      color: var(--burgundy);
      display: block;
      margin-top: 2px;
    }

    /* Client & Event Info Grid */
    .info-card {
      background: var(--cream);
      border: 1px solid var(--border);
      border-radius: 8px;
      padding: 8px 12px;
      margin-bottom: 8px;
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 6px 14px;
      font-size: 10.5px;
    }
    .info-row {
      display: flex;
      align-items: center;
      gap: 6px;
    }
    .info-label {
      color: #64748b;
      font-weight: 600;
      min-width: 90px;
    }
    .info-value {
      color: #0f172a;
      font-weight: 800;
    }
    .phone-highlight {
      font-family: monospace;
      font-size: 12px;
      color: var(--burgundy);
      font-weight: 900;
      letter-spacing: 0.5px;
      direction: ltr;
      display: inline-block;
    }

    /* Table */
    .table-container {
      margin-bottom: 8px;
      flex-grow: 1;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      font-size: 10.5px;
    }
    th {
      background: var(--burgundy);
      color: white;
      padding: 6px 8px;
      font-weight: 800;
      font-size: 10.5px;
      border: 1px solid #560820;
    }
    td {
      padding: 5px 8px;
      border: 1px solid #e2e8f0;
      vertical-align: middle;
    }
    tr:nth-child(even) td {
      background: #fafafa;
    }

    /* Financial Summary Box */
    .finance-grid {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 8px;
      margin-bottom: 8px;
    }
    .finance-box {
      border: 1.5px solid var(--gold);
      border-radius: 8px;
      padding: 6px 10px;
      text-align: center;
      background: #ffffff;
    }
    .finance-box.highlight {
      background: #fefce8;
      border-color: #ca8a04;
    }
    .finance-label {
      font-size: 10px;
      font-weight: 700;
      color: #64748b;
    }
    .finance-val {
      font-size: 13.5px;
      font-weight: 900;
      color: var(--burgundy-dark);
      margin-top: 1px;
    }
    .finance-val.green {
      color: #059669;
    }

    /* Notes */
    .notes-box {
      background: #f8fafc;
      border: 1px dashed #cbd5e1;
      border-radius: 6px;
      padding: 5px 10px;
      font-size: 9.5px;
      margin-bottom: 8px;
      color: #475569;
    }

    /* Footer */
    .footer {
      border-top: 1.5px solid var(--gold);
      padding-top: 6px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      font-size: 9.5px;
      color: #64748b;
    }
    .footer-hotline {
      font-weight: 900;
      font-size: 11px;
      color: var(--burgundy);
      direction: ltr;
      display: inline-block;
    }

    @page {
      size: A4 portrait;
      margin: 8mm;
    }

    @media print {
      body {
        background: white !important;
        padding: 0 !important;
      }
      .no-print {
        display: none !important;
      }
      .page-a4 {
        border: 1.5px solid var(--gold) !important;
        box-shadow: none !important;
        width: 100% !important;
        height: 100% !important;
        max-height: 285mm !important;
        border-radius: 0 !important;
        padding: 7mm 10mm !important;
        page-break-after: avoid !important;
        page-break-inside: avoid !important;
      }
    }
  </style>
</head>
<body>

  <!-- Controls for browser preview -->
  <div class="no-print">
    <div>
      <span style="font-weight: 800; color: #7A0C2E;">\u0625\u064A\u0635\u0627\u0644 \u062D\u062C\u0632 \u0645\u0639\u062A\u0645\u062F \u0648\u0645\u0633\u062F\u062F \u0627\u0644\u0639\u0631\u0628\u0648\u0646 (A4 \u0635\u0641\u062D\u0629 \u0648\u0627\u062D\u062F\u0629)</span>
      <span style="font-size: 10px; color: #64748b; margin-right: 8px;">\u0645\u062E\u0635\u0635 \u0644\u0644\u0639\u0645\u064A\u0644 \u0648\u0645\u0646\u062F\u0648\u0628 \u0627\u0644\u062A\u0633\u0644\u064A\u0645</span>
    </div>
    <div style="display: flex; gap: 8px;">
      <button onclick="window.print()" class="btn btn-gold">
        \u{1F5A8}\uFE0F \u0637\u0628\u0627\u0639\u0629 \u0623\u0648 \u062D\u0641\u0638 \u0643\u0645\u0644\u0641 PDF
      </button>
      <a href="https://wa.me/2${encodeURIComponent(String(booking.customerPhone || "").replace(/\D/g, ""))}?text=${encodeURIComponent(`\u26A0\uFE0F \u062A\u0646\u0628\u064A\u0647 \u0647\u0627\u0645: \u0644\u0627 \u0625\u0631\u062C\u0627\u0639 \u0644\u0644\u0637\u0644\u0628\u0627\u062A \u0628\u0639\u062F \u0627\u0644\u0625\u0633\u062A\u0644\u0627\u0645.
\u0623\u0647\u0644\u0627\u064B \u0628\u062D\u0636\u0631\u062A\u0643 \u0623\u0633\u062A\u0627\u0630 ${booking.customerName}\u060C \u0645\u0631\u0641\u0642 \u0625\u0634\u0639\u0627\u0631 \u062D\u062C\u0632\u0643 \u0627\u0644\u0645\u0639\u062A\u0645\u062F \u0628\u0631\u0642\u0645 ${booking.bookingCode} (${stageLabel}) \u0645\u0639 \u0633\u064A\u0644\u064A\u0628\u0631\u064A \u0643\u0627\u062A\u0631\u064A\u0646\u062C.`)}" target="_blank" class="btn btn-outline">
        \u{1F4AC} \u0645\u0634\u0627\u0631\u0643\u0629 \u0628\u0627\u0644\u0648\u0627\u062A\u0633\u0627\u0628
      </a>
    </div>
  </div>

  <div class="page-a4">
    <!-- Top Policy Notice -->
    <div class="policy-banner">
      <span>\u26A0\uFE0F \u062A\u0646\u0628\u064A\u0647 \u0647\u0627\u0645 \u0644\u0644\u0639\u0645\u064A\u0644:</span>
      <strong>\u0644\u0627 \u0625\u0631\u062C\u0627\u0639 \u0644\u0644\u0637\u0644\u0628\u0627\u062A \u0628\u0639\u062F \u0627\u0644\u0625\u0633\u062A\u0644\u0627\u0645</strong>
    </div>

    <!-- Header -->
    <div class="header">
      <div style="display: flex; align-items: center; gap: 10px;">
        <img src="${CELEBRE_CONFIG.logoUrl}" alt="C\xC9L\xC8BRE Catering Logo" style="height: 54px; width: 54px; object-fit: contain; border-radius: 9999px; background: #FAF8F5; border: 1px solid #E5D7B7;" />
        <div>
          <div class="brand-title">C\xC9L\xC8BRE CATERING</div>
          <div class="brand-sub">\u0643\u0644 \u0645\u0646\u0627\u0633\u0628\u0629.. \u0623\u062D\u0644\u0649 \u0645\u0639 \u0633\u064A\u0644\u064A\u0628\u0631\u064A | \u0643\u0627\u062A\u0631\u064A\u0646\u062C \u0627\u0644\u0645\u0646\u0627\u0633\u0628\u0627\u062A \u0648\u0627\u0644\u0623\u0641\u0631\u0627\u062D</div>
        </div>
      </div>
      <div style="text-align: left;">
        <div class="badge-confirmed">
          \u2713 \u0625\u0634\u0639\u0627\u0631 \u062D\u062C\u0632 \u0645\u0639\u062A\u0645\u062F \u2022 ${escapeHtml2(stageLabel)}
          <span class="booking-number">${escapeHtml2(booking.bookingCode)}</span>
        </div>
        <div style="font-size: 9px; color: #64748b; margin-top: 2px;">
          \u0625\u0635\u062F\u0627\u0631 v${booking.version || 1} \u2022 ${(/* @__PURE__ */ new Date()).toLocaleDateString("ar-EG")}
        </div>
      </div>
    </div>

    <!-- Client & Event Info Card -->
    <div class="info-card">
      <div class="info-row">
        <span class="info-label">\u0627\u0633\u0645 \u0627\u0644\u0639\u0645\u064A\u0644:</span>
        <span class="info-value">${escapeHtml2(booking.customerName)}</span>
      </div>
      <div class="info-row">
        <span class="info-label">\u0627\u0644\u0645\u0646\u0627\u0633\u0628\u0629:</span>
        <span class="info-value">${escapeHtml2(booking.eventName)}</span>
      </div>
      <div class="info-row">
        <span class="info-label">\u0631\u0642\u0645 \u0627\u0644\u0645\u0648\u0628\u0627\u064A\u0644:</span>
        <span class="info-value phone-highlight">${escapeHtml2(booking.customerPhone)}</span>
      </div>
      <div class="info-row">
        <span class="info-label">\u062A\u0627\u0631\u064A\u062E \u0648\u0645\u0648\u0639\u062F \u0627\u0644\u062A\u0633\u0644\u064A\u0645:</span>
        <span class="info-value">${escapeHtml2(booking.eventDate)} \u0627\u0644\u0633\u0627\u0639\u0629 ${escapeHtml2(booking.deliveryTime)}</span>
      </div>
      <div class="info-row" style="grid-column: span 2;">
        <span class="info-label">\u0645\u0643\u0627\u0646 \u0648\u0639\u0646\u0648\u0627\u0646 \u0627\u0644\u062A\u0633\u0644\u064A\u0645:</span>
        <span class="info-value">${escapeHtml2(booking.deliveryGovernorate)} \u2013 ${escapeHtml2(booking.deliveryAddress)}</span>
      </div>
    </div>

    <!-- Meals Table -->
    <div class="table-container">
      <table>
        <thead>
          <tr>
            <th style="width: 25px;">#</th>
            <th>\u0627\u0644\u0648\u062C\u0628\u0629 \u0648\u0627\u0644\u0645\u0643\u0648\u0646\u0627\u062A</th>
            <th style="width: 75px; text-align: center;">\u0627\u0644\u0643\u0645\u064A\u0629</th>
            <th style="width: 120px;">\u0627\u0644\u0645\u0634\u0631\u0648\u0628</th>
            <th style="width: 135px;">\u0642\u0637\u0639\u0629 \u0634\u0631\u0642\u064A</th>
            <th style="width: 70px; text-align: center;">\u0633\u0639\u0631 \u0627\u0644\u0648\u062C\u0628\u0629</th>
            <th style="width: 80px; text-align: center;">\u0627\u0644\u0625\u062C\u0645\u0627\u0644\u064A</th>
          </tr>
        </thead>
        <tbody>
          ${itemsRows}
        </tbody>
      </table>
    </div>

    <!-- Financial Breakdown -->
    <div class="finance-grid">
      <div class="finance-box">
        <div class="finance-label">\u0625\u062C\u0645\u0627\u0644\u064A \u0642\u064A\u0645\u0629 \u0627\u0644\u0637\u0644\u0628</div>
        <div class="finance-val">${total.toLocaleString("en-US")} \u062C.\u0645</div>
      </div>
      <div class="finance-box highlight">
        <div class="finance-label">\u0627\u0644\u0639\u0631\u0628\u0648\u0646 \u0627\u0644\u0645\u0633\u062F\u062F \u0641\u0639\u0644\u064A\u0627\u064B</div>
        <div class="finance-val green">${verifiedPaid.toLocaleString("en-US")} \u062C.\u0645</div>
      </div>
      <div class="finance-box">
        <div class="finance-label">\u0627\u0644\u0645\u062A\u0628\u0642\u064A \u0627\u0644\u0645\u0633\u062A\u062D\u0642 \u0639\u0646\u062F \u0627\u0644\u0627\u0633\u062A\u0644\u0627\u0645</div>
        <div class="finance-val">${remaining.toLocaleString("en-US")} \u062C.\u0645</div>
      </div>
    </div>

    <!-- Customer Notes -->
    <div class="notes-box">
      <strong>\u0645\u0644\u0627\u062D\u0638\u0627\u062A \u0648\u062A\u0639\u0644\u064A\u0645\u0627\u062A \u0627\u0644\u0639\u0645\u064A\u0644:</strong>
      <span>${booking.notes && booking.notes.trim() ? escapeHtml2(booking.notes.trim()) : "\u0644\u0627 \u062A\u0648\u062C\u062F \u0645\u0644\u0627\u062D\u0638\u0627\u062A \u0625\u0636\u0627\u0641\u064A\u0629. \u0627\u0644\u062A\u0639\u0628\u0626\u0629 \u0641\u064A \u0639\u0644\u0628\u0629 \u0633\u064A\u0644\u064A\u0628\u0631\u064A \u0627\u0644\u0628\u064A\u0636\u0627\u0621 \u0627\u0644\u0631\u0633\u0645\u064A\u0629 \u0645\u0639 \u0634\u0648\u0643\u0629 \u0648\u0645\u0646\u062F\u064A\u0644 \u0645\u0639\u0637\u0631."}</span>
    </div>

    <!-- Footer -->
    <div class="footer">
      <div>
        <span>\u0627\u0644\u062A\u0639\u0628\u0626\u0629 \u0627\u0644\u0631\u0633\u0645\u064A\u0629 \u0627\u0644\u0645\u0639\u062A\u0645\u062F\u0629: <strong>\u0627\u0644\u0639\u0644\u0628\u0629 \u0627\u0644\u0628\u064A\u0636\u0627\u0621 \u0627\u0644\u0641\u0627\u062E\u0631\u0629 \u0644\u0640 Celebre Catering</strong></span>
        <span style="margin: 0 6px;">\u2022</span>
        <span>\u0627\u0644\u0641\u0631\u0639 \u0627\u0644\u0631\u0626\u064A\u0633\u064A: \u0627\u0644\u0642\u0627\u0647\u0631\u0629 \u0648\u0627\u0644\u062C\u064A\u0632\u0629</span>
      </div>
      <div>
        <span>\u0627\u0644\u062E\u0637 \u0627\u0644\u0633\u0627\u062E\u0646 \u0648\u0627\u0644\u062D\u062C\u0648\u0632\u0627\u062A: </span>
        <span class="footer-hotline">01284484868</span>
        <span style="margin: 0 6px;">\u2022</span>
        <span>celebre-eg.com</span>
      </div>
    </div>
  </div>

  ${autoPrint ? '<script>window.addEventListener("DOMContentLoaded", () => window.print());</script>' : ""}
</body>
</html>`;
}

// scripts/migrate-to-postgres.ts
import fs5 from "fs";
import path5 from "path";
import { PrismaClient } from "@prisma/client";
async function runSafeMigration() {
  const databaseUrl2 = process.env.DATABASE_URL;
  if (!databaseUrl2) {
    console.error("\u274C \u062E\u0637\u0623: \u0645\u062A\u063A\u064A\u0631 DATABASE_URL \u063A\u064A\u0631 \u0645\u062D\u062F\u062F. \u064A\u0631\u062C\u0649 \u062A\u0648\u0641\u064A\u0631 \u0631\u0627\u0628\u0637 \u0627\u062A\u0635\u0627\u0644 PostgreSQL \u0642\u0628\u0644 \u062A\u0634\u063A\u064A\u0644 \u0627\u0644\u062A\u0631\u062D\u064A\u0644.");
    process.exit(1);
  }
  const formattedUrl = formatDatabaseUrl(databaseUrl2);
  const prisma2 = new PrismaClient({
    datasources: {
      db: {
        url: formattedUrl
      }
    }
  });
  const backupPath = path5.resolve(process.cwd(), "data", "backup-35-bookings.json");
  if (!fs5.existsSync(backupPath)) {
    console.error("\u274C \u062E\u0637\u0623: \u0645\u0644\u0641 \u0627\u0644\u0646\u0633\u062E\u0629 \u0627\u0644\u0627\u062D\u062A\u064A\u0627\u0637\u064A\u0629 \u063A\u064A\u0631 \u0645\u0648\u062C\u0648\u062F:", backupPath);
    process.exit(1);
  }
  const backupData = JSON.parse(fs5.readFileSync(backupPath, "utf8"));
  const sourceBookings = backupData.bookings || [];
  const sourceMeals = backupData.meals || [];
  const sourcePayments = backupData.payments || [];
  const sourceFactoryOrders = backupData.factoryOrders || [];
  const sourceAdminUsers = backupData.adminUsers || [];
  console.log("====================================================");
  console.log("\u{1F680} \u0628\u062F\u0621 \u062E\u0637\u0629 \u0627\u0644\u062A\u0631\u062D\u064A\u0644 \u0627\u0644\u0622\u0645\u0646 \u0627\u0644\u0645\u0648\u062B\u0642 \u0628\u0627\u0644\u0645\u0639\u0627\u0645\u0644\u0627\u062A (Prisma Transactions)");
  console.log("====================================================");
  console.log(`\u{1F4E6} \u0639\u062F\u062F \u0627\u0644\u062D\u062C\u0648\u0632\u0627\u062A \u0627\u0644\u0645\u0635\u062F\u0631\u064A\u0629 \u0627\u0644\u0645\u0639\u062A\u0645\u062F\u0629: ${sourceBookings.length} \u062D\u062C\u0632`);
  console.log(`\u{1F372} \u0639\u062F\u062F \u0627\u0644\u0648\u062C\u0628\u0627\u062A \u0627\u0644\u0645\u0635\u062F\u0631\u064A\u0629: ${sourceMeals.length} \u0648\u062C\u0628\u0629`);
  console.log(`\u{1F4B3} \u0639\u062F\u062F \u0633\u062C\u0644\u0627\u062A \u0627\u0644\u062F\u0641\u0639\u0627\u062A (\u0627\u0644\u0639\u0631\u0628\u0648\u0646): ${sourcePayments.length} \u0633\u062C\u0644`);
  console.log(`\u{1F3ED} \u0639\u062F\u062F \u0623\u0648\u0627\u0645\u0631 \u0627\u0644\u062A\u0634\u063A\u064A\u0644 \u0644\u0644\u0645\u0635\u0646\u0639: ${sourceFactoryOrders.length} \u0623\u0645\u0631`);
  try {
    await prisma2.$connect();
    console.log("\u2705 \u062A\u0645 \u0627\u0644\u0627\u062A\u0635\u0627\u0644 \u0628\u0642\u0627\u0639\u062F\u0629 \u0628\u064A\u0627\u0646\u0627\u062A PostgreSQL \u0628\u0646\u062C\u0627\u062D.");
    const preBookingCount = await prisma2.booking.count();
    const preMealCount = await prisma2.meal.count();
    console.log(`\u{1F4CA} \u0639\u062F\u062F \u0627\u0644\u062D\u062C\u0648\u0632\u0627\u062A \u0627\u0644\u0645\u0648\u062C\u0648\u062F\u0629 \u0645\u0633\u0628\u0642\u0627\u064B \u0641\u064A PostgreSQL: ${preBookingCount}`);
    console.log(`\u{1F4CA} \u0639\u062F\u062F \u0627\u0644\u0648\u062C\u0628\u0627\u062A \u0627\u0644\u0645\u0648\u062C\u0648\u062F\u0629 \u0645\u0633\u0628\u0642\u0627\u064B \u0641\u064A PostgreSQL: ${preMealCount}`);
    console.log("\n--- 1. \u062A\u0631\u062D\u064A\u0644 \u0648\u062A\u062D\u062F\u064A\u062B \u0642\u0627\u0626\u0645\u0629 \u0627\u0644\u0648\u062C\u0628\u0627\u062A ---");
    for (const m of sourceMeals) {
      await prisma2.meal.upsert({
        where: { code: m.code },
        update: {
          name: m.name,
          category: m.category,
          ingredients: m.ingredients,
          distributorPrice: m.distributorPrice,
          factoryPrice: m.factoryPrice,
          hasJuice: m.hasJuice ?? true,
          isActive: m.isActive ?? true,
          image: m.image
        },
        create: {
          id: m.id || `meal-${m.code}`,
          code: m.code,
          name: m.name,
          category: m.category,
          ingredients: m.ingredients,
          distributorPrice: m.distributorPrice,
          factoryPrice: m.factoryPrice,
          hasJuice: m.hasJuice ?? true,
          isActive: m.isActive ?? true,
          image: m.image
        }
      });
    }
    console.log(`\u2705 \u062A\u0645 \u062A\u0631\u062D\u064A\u0644 \u0627\u0644\u0640 ${sourceMeals.length} \u0648\u062C\u0628\u0629 \u0628\u0646\u062C\u0627\u062D.`);
    console.log("\n--- 2. \u062A\u0631\u062D\u064A\u0644 \u0627\u0644\u062D\u062C\u0648\u0632\u0627\u062A \u0627\u0644\u0645\u0639\u062A\u0645\u062F\u0629 (\u0645\u0639 \u0627\u0633\u062A\u0628\u0639\u0627\u062F \u0627\u0644\u062D\u062C\u0648\u0632\u0627\u062A \u0627\u0644\u062A\u062C\u0631\u064A\u0628\u064A\u0629 \u0648\u0627\u0644\u0648\u0647\u0645\u064A\u0629 \u062A\u0645\u0627\u0645\u0627\u064B) ---");
    let insertedBookings = 0;
    let existingBookings = 0;
    const verifiedSourceBookings = sourceBookings.filter((b) => {
      if (b.bookingCode === "CLB-2026-5131" || b.customerPhone === "01158855911") return true;
      if (b.isTest) return false;
      const name = (b.customerName || "").toLowerCase();
      if (name.includes("\u062A\u062C\u0631\u0628") || name.includes("\u0641\u062D\u0635") || name.includes("\u0627\u062E\u062A\u0628\u0627\u0631") || name.includes("\u062A\u0633\u062A")) return false;
      return false;
    });
    for (const b of verifiedSourceBookings) {
      await prisma2.$transaction(async (tx) => {
        const existing = await tx.booking.findUnique({
          where: { bookingCode: b.bookingCode }
        });
        if (existing) {
          existingBookings++;
          return;
        }
        await tx.booking.create({
          data: {
            id: b.id,
            bookingCode: b.bookingCode,
            securityCode: b.securityCode,
            customerName: b.customerName,
            customerPhone: b.customerPhone,
            customerWhatsapp: b.customerWhatsapp || b.customerPhone,
            preferredContact: b.preferredContact || "whatsapp",
            eventName: b.eventName,
            eventDate: b.eventDate,
            deliveryTime: b.deliveryTime,
            deliveryGovernorate: b.deliveryGovernorate,
            deliveryAddress: b.deliveryAddress,
            notes: b.notes || "",
            totalMealsCount: b.totalMealsCount,
            totalDistributorPrice: b.totalDistributorPrice,
            totalFactoryPrice: b.totalFactoryPrice || null,
            profitMargin: b.profitMargin || null,
            paidAmount: b.paidAmount || 0,
            remainingAmount: b.remainingAmount,
            status: b.status || "INITIAL",
            statusNotes: b.statusNotes || "",
            version: b.version || 1,
            createdAt: b.createdAt ? new Date(b.createdAt) : /* @__PURE__ */ new Date(),
            updatedAt: b.updatedAt ? new Date(b.updatedAt) : /* @__PURE__ */ new Date(),
            items: {
              create: (b.items || []).map((it) => ({
                mealId: it.mealId || it.mealCode,
                mealCode: it.mealCode,
                mealName: it.mealName,
                category: it.category || "mix_box",
                ingredients: it.ingredients,
                quantity: it.quantity,
                drinkOption: it.drinkOption || "standard",
                baseDistributorPrice: it.baseDistributorPrice,
                unitDistributorPrice: it.unitDistributorPrice,
                totalDistributorPrice: it.totalDistributorPrice,
                baseFactoryPrice: it.baseFactoryPrice,
                unitFactoryPrice: it.unitFactoryPrice,
                totalFactoryPrice: it.totalFactoryPrice
              }))
            }
          }
        });
        const relatedPayments = sourcePayments.filter((p) => p.bookingId === b.id);
        for (const p of relatedPayments) {
          await tx.payment.create({
            data: {
              id: p.id,
              bookingId: p.bookingId,
              amount: p.amount,
              method: p.method,
              date: p.date,
              notes: p.notes || "",
              receiptNumber: p.receiptNumber || null,
              createdAt: p.createdAt ? new Date(p.createdAt) : /* @__PURE__ */ new Date()
            }
          });
        }
        const relatedOrders = sourceFactoryOrders.filter((fo) => fo.bookingId === b.id);
        for (const fo of relatedOrders) {
          await tx.factoryOrder.create({
            data: {
              id: fo.id,
              orderNumber: fo.orderNumber,
              bookingId: fo.bookingId,
              bookingCode: fo.bookingCode,
              version: fo.version || 1,
              status: fo.status || "PENDING",
              eventDate: fo.eventDate,
              deliveryTime: fo.deliveryTime,
              deliveryLocation: fo.deliveryLocation,
              itemsJson: typeof fo.items === "string" ? fo.items : JSON.stringify(fo.items || []),
              packagingNotes: fo.packagingNotes || "",
              preparedAt: fo.preparedAt ? new Date(fo.preparedAt) : null,
              createdAt: fo.createdAt ? new Date(fo.createdAt) : /* @__PURE__ */ new Date()
            }
          });
        }
        insertedBookings++;
      });
    }
    console.log("\n--- 3. \u062A\u0631\u062D\u064A\u0644 \u062D\u0633\u0627\u0628\u0627\u062A \u0627\u0644\u0625\u062F\u0627\u0631\u0629 ---");
    for (const u of sourceAdminUsers) {
      await prisma2.adminUser.upsert({
        where: { username: u.username },
        update: {
          email: u.email,
          role: u.role,
          name: u.name,
          passwordHash: u.passwordHash
        },
        create: {
          id: u.id,
          username: u.username,
          email: u.email,
          role: u.role,
          name: u.name,
          passwordHash: u.passwordHash
        }
      });
    }
    const postBookingCount = await prisma2.booking.count();
    const postMealCount = await prisma2.meal.count();
    const postPaymentCount = await prisma2.payment.count();
    const postOrderCount = await prisma2.factoryOrder.count();
    console.log(`
====================================================`);
    console.log(`\u{1F4CA} \u062A\u0642\u0631\u064A\u0631 \u0646\u062A\u0627\u0626\u062C \u0627\u0644\u062A\u0631\u062D\u064A\u0644 \u0627\u0644\u0631\u0642\u0627\u0628\u064A \u0627\u0644\u0634\u0627\u0645\u0644:`);
    console.log(`- \u062D\u062C\u0648\u0632\u0627\u062A \u062C\u062F\u064A\u062F\u0629 \u0623\u064F\u0636\u064A\u0641\u062A \u0628\u0646\u062C\u0627\u062D: ${insertedBookings}`);
    console.log(`- \u062D\u062C\u0648\u0632\u0627\u062A \u0643\u0627\u0646\u062A \u0645\u0648\u062C\u0648\u062F\u0629 \u0645\u0633\u0628\u0642\u0627\u064B (\u062A\u0645 \u062A\u062E\u0637\u064A\u0647\u0627 \u0644\u0645\u0646\u0639 \u0627\u0644\u062A\u0643\u0631\u0627\u0631): ${existingBookings}`);
    console.log(`- \u0625\u062C\u0645\u0627\u0644\u064A \u0627\u0644\u062D\u062C\u0648\u0632\u0627\u062A \u0641\u064A PostgreSQL \u0627\u0644\u0622\u0646: ${postBookingCount}`);
    console.log(`- \u0625\u062C\u0645\u0627\u0644\u064A \u0642\u0627\u0626\u0645\u0629 \u0627\u0644\u0648\u062C\u0628\u0627\u062A \u0641\u064A PostgreSQL \u0627\u0644\u0622\u0646: ${postMealCount}`);
    console.log(`- \u0625\u062C\u0645\u0627\u0644\u064A \u0627\u0644\u062F\u0641\u0639\u0627\u062A \u0641\u064A PostgreSQL \u0627\u0644\u0622\u0646: ${postPaymentCount}`);
    console.log(`- \u0625\u062C\u0645\u0627\u0644\u064A \u0623\u0648\u0627\u0645\u0631 \u0627\u0644\u0645\u0635\u0646\u0639 \u0641\u064A PostgreSQL \u0627\u0644\u0622\u0646: ${postOrderCount}`);
    console.log(`====================================================`);
    const testSample = await prisma2.booking.findFirst({
      where: { bookingCode: "CLB-2026-8934" },
      include: { items: true, payments: true, factoryOrders: true }
    });
    if (testSample) {
      console.log(`\u2705 \u0641\u062D\u0635 \u0639\u064A\u0646\u0629 \u0645\u062A\u0643\u0627\u0645\u0644\u0629: \u0627\u0644\u062D\u062C\u0632 CLB-2026-8934 \u0645\u0633\u062A\u0631\u062C\u0639 \u0645\u0639 ${testSample.items.length} \u0648\u062C\u0628\u0629 \u0648 ${testSample.payments.length} \u062F\u0641\u0639\u0629 \u0648 ${testSample.factoryOrders.length} \u0623\u0645\u0631 \u062A\u0634\u063A\u064A\u0644.`);
    }
    console.log("\u{1F389} \u0627\u0643\u062A\u0645\u0644\u062A \u0639\u0645\u0644\u064A\u0629 \u0627\u0644\u062A\u0631\u062D\u064A\u0644 \u0627\u0644\u0630\u0631\u064A \u0628\u0646\u062C\u0627\u062D \u062A\u0627\u0645 \u0648\u0628\u0623\u0645\u0627\u0646 \u0643\u0627\u0645\u0644 100%.");
    return {
      success: true,
      insertedBookings,
      existingBookings,
      postBookingCount,
      postMealCount,
      postPaymentCount,
      postOrderCount
    };
  } catch (err) {
    console.error("\u274C \u062D\u062F\u062B \u062E\u0637\u0623 \u0623\u062B\u0646\u0627\u0621 \u0627\u0644\u062A\u0631\u062D\u064A\u0644:", err);
    throw err;
  } finally {
    await prisma2.$disconnect();
  }
}
if (process.argv[1] && process.argv[1].endsWith("migrate-to-postgres.ts")) {
  runSafeMigration();
}

// src/server/authSession.ts
import jwt from "jsonwebtoken";
import crypto4 from "crypto";
var JWT_SECRET = process.env.JWT_SECRET || "celebre-catering-jwt-super-secret-key-2026";
var INACTIVITY_TIMEOUT_MS = 15 * 60 * 1e3;
var activeSessions = /* @__PURE__ */ new Map();
setInterval(() => {
  const now = Date.now();
  for (const [sid, session] of activeSessions.entries()) {
    if (now - session.lastActivityAt > INACTIVITY_TIMEOUT_MS * 2) {
      activeSessions.delete(sid);
    }
  }
}, 5 * 60 * 1e3);
function createAdminSession(user, res) {
  const sessionId = crypto4.randomUUID();
  const now = Date.now();
  const session = {
    sessionId,
    userId: user.id,
    username: user.username,
    role: user.role,
    name: user.name,
    createdAt: now,
    lastActivityAt: now
  };
  activeSessions.set(sessionId, session);
  const token = jwt.sign(
    {
      id: user.id,
      sessionId,
      username: user.username,
      email: user.email,
      role: user.role,
      name: user.name
    },
    JWT_SECRET,
    { expiresIn: "2h" }
    // Hard expiration cap (while inactivity enforces 15 mins)
  );
  if (res && typeof res.cookie === "function") {
    res.cookie("celebre_admin_session", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: INACTIVITY_TIMEOUT_MS,
      path: "/"
    });
  }
  return { token, sessionId, session };
}
function validateAdminSession(req, res) {
  let token = void 0;
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith("Bearer ")) {
    token = authHeader.split(" ")[1];
  } else if (req.cookies && req.cookies.celebre_admin_session) {
    token = req.cookies.celebre_admin_session;
  }
  if (!token) {
    return {
      valid: false,
      error: "\u063A\u064A\u0631 \u0645\u0635\u0631\u062D: \u064A\u0644\u0632\u0645 \u062A\u0633\u062C\u064A\u0644 \u0627\u0644\u062F\u062E\u0648\u0644 \u0644\u0644\u0648\u0635\u0648\u0644 \u0625\u0644\u0649 \u0644\u0648\u062D\u0629 \u0627\u0644\u0625\u062F\u0627\u0631\u0629",
      code: "UNAUTHORIZED"
    };
  }
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    const sessionId = decoded.sessionId;
    if (!sessionId) {
      return {
        valid: false,
        error: "\u062C\u0644\u0633\u0629 \u0642\u062F\u064A\u0645\u0629 \u0623\u0648 \u063A\u064A\u0631 \u0635\u0627\u0644\u062D\u0629\u060C \u064A\u0631\u062C\u0649 \u062A\u0633\u062C\u064A\u0644 \u0627\u0644\u062F\u062E\u0648\u0644 \u0645\u062C\u062F\u062F\u0627\u064B",
        code: "INVALID_TOKEN"
      };
    }
    const session = activeSessions.get(sessionId);
    if (!session) {
      if (res && typeof res.clearCookie === "function") {
        res.clearCookie("celebre_admin_session", { path: "/" });
      }
      return {
        valid: false,
        error: "\u062C\u0644\u0633\u0629 \u0627\u0644\u062F\u062E\u0648\u0644 \u0645\u0644\u063A\u0627\u0629 \u0623\u0648 \u0645\u0646\u062A\u0647\u064A\u0629\u060C \u064A\u0631\u062C\u0649 \u062A\u0633\u062C\u064A\u0644 \u0627\u0644\u062F\u062E\u0648\u0644 \u0645\u062C\u062F\u062F\u0627\u064B",
        code: "SESSION_REVOKED"
      };
    }
    const now = Date.now();
    if (now - session.lastActivityAt > INACTIVITY_TIMEOUT_MS) {
      activeSessions.delete(sessionId);
      if (res && typeof res.clearCookie === "function") {
        res.clearCookie("celebre_admin_session", { path: "/" });
      }
      return {
        valid: false,
        error: "\u0627\u0646\u062A\u0647\u062A \u0627\u0644\u062C\u0644\u0633\u0629 \u0628\u0633\u0628\u0628 \u0639\u062F\u0645 \u0627\u0644\u0646\u0634\u0627\u0637 (15 \u062F\u0642\u064A\u0642\u0629)",
        code: "SESSION_INACTIVITY_TIMEOUT"
      };
    }
    session.lastActivityAt = now;
    if (res && typeof res.cookie === "function") {
      res.cookie("celebre_admin_session", token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        maxAge: INACTIVITY_TIMEOUT_MS,
        path: "/"
      });
    }
    const user = {
      id: session.userId,
      username: session.username,
      email: decoded.email || `${session.username}@celebre-eg.com`,
      role: session.role,
      name: session.name
    };
    return {
      valid: true,
      user,
      session
    };
  } catch (err) {
    if (res && typeof res.clearCookie === "function") {
      res.clearCookie("celebre_admin_session", { path: "/" });
    }
    return {
      valid: false,
      error: "\u062C\u0644\u0633\u0629 \u0627\u0644\u062F\u062E\u0648\u0644 \u0645\u0646\u062A\u0647\u064A\u0629 \u0623\u0648 \u063A\u064A\u0631 \u0635\u0627\u0644\u062D\u0629",
      code: "INVALID_TOKEN"
    };
  }
}
function revokeAdminSession(sessionId, res) {
  activeSessions.delete(sessionId);
  if (res && typeof res.clearCookie === "function") {
    res.clearCookie("celebre_admin_session", { path: "/" });
  }
}
function revokeAllUserSessions(userId, res) {
  for (const [sid, session] of activeSessions.entries()) {
    if (session.userId === userId) {
      activeSessions.delete(sid);
    }
  }
  if (res && typeof res.clearCookie === "function") {
    res.clearCookie("celebre_admin_session", { path: "/" });
  }
}

// src/server/routes.ts
import pg2 from "pg";
var apiRouter = Router2();
function requireAuth(req, res, next) {
  const result = validateAdminSession(req, res);
  if (!result.valid || !result.user) {
    res.status(401).json({
      error: result.error || "\u063A\u064A\u0631 \u0645\u0635\u0631\u062D: \u064A\u0644\u0632\u0645 \u062A\u0633\u062C\u064A\u0644 \u0627\u0644\u062F\u062E\u0648\u0644",
      code: result.code || "UNAUTHORIZED"
    });
    return;
  }
  req.user = result.user;
  req.sessionId = result.session?.sessionId;
  next();
}
function requireRole(allowedRoles) {
  return (req, res, next) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      res.status(403).json({ error: "\u0644\u064A\u0633 \u0644\u062F\u064A\u0643 \u0635\u0644\u0627\u062D\u064A\u0629 \u0644\u062A\u0646\u0641\u064A\u0630 \u0647\u0630\u0627 \u0627\u0644\u0625\u062C\u0631\u0627\u0621" });
      return;
    }
    next();
  };
}
apiRouter.get("/", (_req, res) => {
  res.json({
    name: "Celebre Catering API",
    status: "healthy",
    version: "2.1.0",
    timestamp: (/* @__PURE__ */ new Date()).toISOString()
  });
});
apiRouter.get("/health", async (_req, res) => {
  let isDbLive = false;
  let tablesReady = false;
  let latencyMs = void 0;
  let dbDiagnostic = "resilient_storage";
  let dbDiagnosticReason = void 0;
  let existingTablesList = [];
  let schemaInitDetails = void 0;
  let pgEngineCheck = { tested: false, connected: false, phase: "idle" };
  if (process.env.DATABASE_URL) {
    const rawUrl = process.env.DATABASE_URL;
    const formattedUrl = formatDatabaseUrl(rawUrl);
    pgEngineCheck.tested = true;
    const pgStart = Date.now();
    const pgUrl = new URL(formattedUrl);
    pgUrl.searchParams.delete("sslmode");
    const pgClient = new pg2.Client({
      connectionString: pgUrl.toString(),
      connectionTimeoutMillis: 7e3,
      ssl: {
        rejectUnauthorized: true,
        ca: SUPABASE_ROOT_CA,
        servername: pgUrl.hostname
      }
    });
    try {
      pgEngineCheck.phase = "connecting";
      await pgClient.connect();
      pgEngineCheck.phase = "query";
      await pgClient.query("SELECT 1");
      pgEngineCheck.phase = "ready";
      pgEngineCheck.connected = true;
      pgEngineCheck.latencyMs = Date.now() - pgStart;
    } catch (pgErr) {
      pgEngineCheck.code = pgErr?.code || pgErr?.name || "ERR_CONNECT";
      const cleanPgMsg = String(pgErr?.message || "").replace(/postgresql:\/\/[^@]+@/, "postgresql://***:***@").replace(/postgres:[^@]+@/, "postgres:***@");
      pgEngineCheck.message = cleanPgMsg.slice(0, 160);
    } finally {
      try {
        await pgClient.end();
      } catch {
      }
    }
    const start = Date.now();
    try {
      const client = getPrismaClient();
      if (client) {
        await client.$queryRaw`SELECT 1`;
        isDbLive = true;
        latencyMs = Date.now() - start;
        const schemaInitResult = await ensureSchemaReady(client);
        tablesReady = schemaInitResult.success;
        existingTablesList = schemaInitResult.tablesFound;
        schemaInitDetails = {
          created: schemaInitResult.created,
          errors: schemaInitResult.errors
        };
        dbDiagnostic = "postgresql";
      }
    } catch (err) {
      logServerError(err, "HealthCheck.DB");
      dbDiagnostic = "postgresql_error";
      const rawLines = String(err?.message || "").split("\n").map((l) => l.trim()).filter((l) => l.length > 0 && !l.startsWith("Invalid `"));
      const firstRealLine = rawLines[0] || String(err?.name || "PrismaConnectionError");
      const cleanMsg = firstRealLine.replace(/postgresql:\/\/[^@]+@/, "postgresql://***:***@").replace(/postgres:[^@]+@/, "postgres:***@");
      dbDiagnosticReason = cleanMsg.slice(0, 180);
    }
  }
  res.json({
    status: "ok",
    database: dbDiagnostic,
    connected: isDbLive,
    tablesReady,
    latencyMs,
    tables: {
      ready: tablesReady,
      count: existingTablesList.length,
      required: REQUIRED_TABLES.length,
      existing: existingTablesList,
      created: schemaInitDetails?.created || [],
      errors: schemaInitDetails?.errors || []
    },
    diagnostic: dbDiagnosticReason || (isDbLive ? "ready" : process.env.DATABASE_URL ? "connection_failed" : "no_database_url"),
    pgTest: pgEngineCheck.tested ? pgEngineCheck : void 0,
    connection: getSafeConnectionMetadata(),
    timestamp: (/* @__PURE__ */ new Date()).toISOString()
  });
});
apiRouter.get("/config", (req, res) => {
  res.json({
    ...CELEBRE_CONFIG,
    currentYear: 2026,
    version: "2.1.0",
    meta: {
      supabaseReady: true,
      databaseType: db.isPostgres() ? "PostgreSQL" : "Resilient File/Memory DB",
      customDomain: "https://celebre-eg.com",
      metaWebhookEndpoint: "/api/webhooks/meta",
      messengerLink: "https://m.me/celebre.catering",
      whatsappNumber: CELEBRE_CONFIG.whatsappNumber
    }
  });
});
apiRouter.get("/menu/pdf", async (req, res) => {
  try {
    const { download, print } = req.query;
    const meals = await db.getMeals(false);
    const html = generateMenuPdfHtml(meals, print === "true");
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate");
    if (download === "true") {
      res.setHeader("Content-Disposition", 'attachment; filename="Celebre-Catering-Official-Menu.html"');
    }
    res.send(html);
  } catch (err) {
    console.error("Error rendering menu PDF HTML:", err);
    res.status(500).json({ error: "\u062A\u0639\u0630\u0631 \u062A\u0648\u0644\u064A\u062F \u0642\u0627\u0626\u0645\u0629 \u0627\u0644\u0645\u0646\u064A\u0648 \u0627\u0644\u0631\u0633\u0645\u064A\u0629" });
  }
});
apiRouter.get("/webhooks/meta", (req, res) => {
  handleMetaWebhookVerification(req, res);
});
apiRouter.post("/webhooks/meta", (req, res) => {
  handleMetaWebhookEvent(req, res);
});
apiRouter.use("/messenger/webhook", messengerWebhookRouter);
apiRouter.get("/meta/status", (req, res) => {
  res.json(getMetaDiagnosticStatus());
});
apiRouter.get("/meals", async (req, res) => {
  try {
    const meals = await db.getMeals(false);
    const sorted = [...meals].filter((m) => m.isActive !== false).sort((a, b) => a.code.localeCompare(b.code, void 0, { numeric: true }));
    res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate");
    res.json(sorted);
  } catch (err) {
    res.status(500).json({ error: err.message || "\u062E\u0637\u0623 \u0641\u064A \u062C\u0644\u0628 \u0642\u0627\u0626\u0645\u0629 \u0627\u0644\u0648\u062C\u0628\u0627\u062A" });
  }
});
apiRouter.post("/bookings", async (req, res) => {
  try {
    const {
      customerName,
      customerPhone,
      customerWhatsapp,
      preferredContact,
      eventName,
      eventDate,
      deliveryTime,
      deliveryGovernorate,
      deliveryAddress,
      notes,
      items
    } = req.body || {};
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    if (!customerName || typeof customerName !== "string" || customerName.trim().length < 2) {
      res.status(400).json({ success: false, error: "\u064A\u0631\u062C\u0649 \u0625\u062F\u062E\u0627\u0644 \u0627\u0633\u0645 \u0627\u0644\u0639\u0645\u064A\u0644 \u0628\u0634\u0643\u0644 \u0635\u062D\u064A\u062D" });
      return;
    }
    if (!customerPhone || typeof customerPhone !== "string" || customerPhone.trim().length < 10) {
      res.status(400).json({ success: false, error: "\u064A\u0631\u062C\u0649 \u0625\u062F\u062E\u0627\u0644 \u0631\u0642\u0645 \u0647\u0627\u062A\u0641 \u0635\u062D\u064A\u062D (11 \u0631\u0642\u0645)" });
      return;
    }
    if (!eventName || !eventDate || !deliveryTime || !deliveryGovernorate || !deliveryAddress) {
      res.status(400).json({ success: false, error: "\u064A\u0631\u062C\u0649 \u0627\u0633\u062A\u0643\u0645\u0627\u0644 \u062C\u0645\u064A\u0639 \u0628\u064A\u0627\u0646\u0627\u062A \u0627\u0644\u0645\u0646\u0627\u0633\u0628\u0629 \u0648\u0645\u0643\u0627\u0646 \u0648\u0645\u0648\u0639\u062F \u0627\u0644\u062A\u0633\u0644\u064A\u0645" });
      return;
    }
    if (!Array.isArray(items) || items.length === 0) {
      res.status(400).json({ success: false, error: "\u064A\u062C\u0628 \u0627\u062E\u062A\u064A\u0627\u0631 \u0648\u062C\u0628\u0629 \u0648\u0627\u062D\u062F\u0629 \u0639\u0644\u0649 \u0627\u0644\u0623\u0642\u0644 \u0644\u0625\u062A\u0645\u0627\u0645 \u0627\u0644\u062D\u062C\u0632" });
      return;
    }
    const totalMealsRequested = items.reduce((sum, it) => sum + Math.max(1, Math.floor(Number(it.quantity) || 0)), 0);
    if (totalMealsRequested < 50) {
      res.status(400).json({
        success: false,
        error: `\u0627\u0644\u062D\u062F \u0627\u0644\u0623\u062F\u0646\u0649 \u0644\u0644\u0637\u0644\u0628 50 \u0648\u062C\u0628\u0629. \u0625\u062C\u0645\u0627\u0644\u064A \u0639\u062F\u062F \u0627\u0644\u0648\u062C\u0628\u0627\u062A \u0627\u0644\u0645\u062D\u062F\u062F\u0629 \u062D\u0627\u0644\u064A\u0627\u064B (${totalMealsRequested} \u0648\u062C\u0628\u0629) \u0623\u0642\u0644 \u0645\u0646 \u0627\u0644\u062D\u062F \u0627\u0644\u0623\u062F\u0646\u0649. \u064A\u0631\u062C\u0649 \u0632\u064A\u0627\u062F\u0629 \u0627\u0644\u0643\u0645\u064A\u0629 \u0625\u0644\u0649 50 \u0648\u062C\u0628\u0629 \u0639\u0644\u0649 \u0627\u0644\u0623\u0642\u0644 \u0644\u0625\u062A\u0645\u0627\u0645 \u0627\u0644\u062D\u062C\u0632.`
      });
      return;
    }
    const booking = await db.createBooking({
      customerName,
      customerPhone,
      customerWhatsapp,
      preferredContact: preferredContact === "phone" ? "phone" : "whatsapp",
      eventName,
      eventDate,
      deliveryTime,
      deliveryGovernorate,
      deliveryAddress,
      notes,
      source: "\u0627\u0644\u0645\u0648\u0642\u0639 \u0627\u0644\u0625\u0644\u0643\u062A\u0631\u0648\u0646\u064A",
      items
    });
    let whatsappUrl = "";
    let messageText = "";
    try {
      const wa = buildBookingWhatsAppMessage(booking);
      whatsappUrl = wa.directUrl;
      messageText = wa.messageText;
    } catch (waErr) {
      console.warn("[WhatsApp Build Warning]:", waErr?.message || waErr);
    }
    const messengerUrl = "https://m.me/celebre.catering";
    let metaDispatchResult = {
      attempted: false,
      delivered: false,
      channel: "DIRECT_LINK_FALLBACK",
      note: "\u0627\u0644\u062D\u062C\u0632 \u0645\u0633\u062C\u0644 \u0641\u064A \u0642\u0627\u0639\u062F\u0629 \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A \u0648\u0645\u062D\u0645\u064A \u0645\u0646 \u0623\u064A \u0627\u0646\u0642\u0637\u0627\u0639 \u062E\u0627\u0631\u062C\u064A."
    };
    try {
      metaDispatchResult = await notifyBookingViaMeta(booking);
    } catch (metaErr) {
      console.warn("[Meta Dispatch Non-blocking Warning]:", metaErr?.message || metaErr);
    }
    const { totalFactoryPrice, profitMargin, ...clientBooking } = booking;
    res.status(201).json({
      success: true,
      booking: clientBooking,
      whatsappUrl,
      whatsappMessage: messageText,
      messengerUrl,
      metaStatus: metaDispatchResult,
      persistenceConfirmed: true
    });
  } catch (err) {
    const sanitized = logServerError(err, "POST /api/bookings");
    res.status(500).json({
      success: false,
      error: sanitized.errorMessage || "\u062D\u062F\u062B \u062E\u0637\u0623 \u0641\u064A \u0627\u0644\u062E\u0627\u062F\u0645 \u0623\u062B\u0646\u0627\u0621 \u062D\u0641\u0638 \u0628\u064A\u0627\u0646\u0627\u062A \u0627\u0644\u062D\u062C\u0632. \u064A\u0631\u062C\u0649 \u0627\u0644\u0645\u062D\u0627\u0648\u0644\u0629 \u0645\u0631\u0629 \u0623\u062E\u0631\u0649.",
      code: sanitized.errorCode
    });
  }
});
apiRouter.get("/bookings/track", async (req, res) => {
  try {
    const { code, verify } = req.query;
    if (!code || typeof code !== "string" || !code.trim()) {
      res.status(400).json({ error: "\u064A\u0631\u062C\u0649 \u062A\u0642\u062F\u064A\u0645 \u0631\u0642\u0645 \u0627\u0644\u062D\u062C\u0632" });
      return;
    }
    const booking = await db.trackBooking(String(code), typeof verify === "string" ? verify : void 0);
    if (!booking) {
      res.status(404).json({ error: "\u0644\u0645 \u064A\u062A\u0645 \u0627\u0644\u0639\u062B\u0648\u0631 \u0639\u0644\u0649 \u062D\u062C\u0632 \u064A\u0637\u0627\u0628\u0642 \u0647\u0630\u0627 \u0627\u0644\u0631\u0642\u0645\u060C \u064A\u0631\u062C\u0649 \u0627\u0644\u062A\u0623\u0643\u062F \u0645\u0646 \u0643\u062A\u0627\u0628\u0629 \u0631\u0642\u0645 \u0627\u0644\u062D\u062C\u0632 \u0623\u0648 \u0631\u0645\u0632 \u0627\u0644\u062A\u062D\u0642\u0642 \u0628\u0634\u0643\u0644 \u0635\u062D\u064A\u062D." });
      return;
    }
    const publicBooking = {
      id: booking.id,
      bookingCode: booking.bookingCode,
      securityCode: booking.securityCode,
      customerName: booking.customerName,
      customerPhone: booking.customerPhone,
      customerWhatsapp: booking.customerWhatsapp,
      preferredContact: booking.preferredContact,
      eventName: booking.eventName,
      eventDate: booking.eventDate,
      deliveryTime: booking.deliveryTime,
      deliveryGovernorate: booking.deliveryGovernorate,
      deliveryAddress: booking.deliveryAddress,
      notes: booking.notes || "",
      totalMealsCount: booking.totalMealsCount,
      totalDistributorPrice: booking.totalDistributorPrice,
      paidAmount: booking.paidAmount,
      remainingAmount: booking.remainingAmount,
      status: booking.status,
      statusNotes: booking.statusNotes || "",
      version: booking.version,
      createdAt: booking.createdAt,
      updatedAt: booking.updatedAt,
      items: (booking.items || []).map((it) => ({
        mealId: it.mealId,
        mealCode: it.mealCode,
        mealName: it.mealName,
        category: it.category,
        ingredients: it.ingredients,
        quantity: it.quantity,
        drinkOption: it.drinkOption,
        orientalSweetOption: it.orientalSweetOption || "none",
        ...it.orientalSweetLabel ? { orientalSweetLabel: it.orientalSweetLabel } : {},
        baseDistributorPrice: it.baseDistributorPrice,
        unitDistributorPrice: it.unitDistributorPrice,
        totalDistributorPrice: it.totalDistributorPrice
      })),
      payments: (booking.payments || []).map((p) => ({
        id: p.id,
        bookingId: p.bookingId,
        amount: p.amount,
        method: p.method,
        date: p.date,
        createdAt: p.createdAt
      }))
    };
    res.json({ success: true, booking: publicBooking });
  } catch (err) {
    res.status(500).json({ error: err.message || "\u062E\u0637\u0623 \u0623\u062B\u0646\u0627\u0621 \u0627\u0644\u0627\u0633\u062A\u0639\u0644\u0627\u0645 \u0639\u0646 \u0627\u0644\u062D\u062C\u0632" });
  }
});
apiRouter.get("/bookings/:id/pdf", async (req, res) => {
  try {
    const { id } = req.params;
    const { download, print, verify } = req.query;
    const booking = await db.getBookingById(id);
    if (!booking) {
      res.status(404).json({ error: "\u0627\u0644\u062D\u062C\u0632 \u063A\u064A\u0631 \u0645\u0648\u062C\u0648\u062F" });
      return;
    }
    if (verify && typeof verify === "string") {
      const allowed = await db.trackBooking(booking.bookingCode, verify);
      if (!allowed) {
        res.status(403).json({ error: "\u0631\u0645\u0632 \u0627\u0644\u062A\u062D\u0642\u0642 \u063A\u064A\u0631 \u0645\u062A\u0637\u0627\u0628\u0642" });
        return;
      }
    }
    const eligibleStatuses = ["CONFIRMED", "IN_PRODUCTION", "READY_FOR_DELIVERY", "DELIVERED", "COMPLETED"];
    if (!eligibleStatuses.includes(booking.status)) {
      res.status(400).json({
        error: `\u0644\u0627 \u064A\u0645\u0643\u0646 \u0625\u0635\u062F\u0627\u0631 \u0625\u064A\u0635\u0627\u0644 \u062A\u0623\u0643\u064A\u062F \u0627\u0644\u062D\u062C\u0632 \u0627\u0644\u0631\u0633\u0645\u064A \u0644\u0623\u0646 \u0627\u0644\u062D\u062C\u0632 \u062D\u0627\u0644\u064A\u0627\u064B \u0641\u064A \u062D\u0627\u0644\u0629 (${booking.status}). \u064A\u0634\u062A\u0631\u0637 \u062A\u0623\u0643\u064A\u062F \u0648\u0627\u0639\u062A\u0645\u0627\u062F \u0627\u0644\u062D\u062C\u0632 \u0623\u0648\u0644\u0627\u064B.`,
        code: "BOOKING_NOT_CONFIRMED"
      });
      return;
    }
    const verifiedDeposit = Number(booking.paidAmount) || 0;
    if (verifiedDeposit <= 0) {
      res.status(400).json({
        error: "\u0644\u0627 \u064A\u0645\u0643\u0646 \u0625\u0635\u062F\u0627\u0631 \u0625\u064A\u0635\u0627\u0644 \u062A\u0623\u0643\u064A\u062F \u0627\u0644\u062D\u062C\u0632 \u0627\u0644\u0631\u0633\u0645\u064A \u0625\u0644\u0627 \u0628\u0639\u062F \u062A\u0633\u062C\u064A\u0644 \u062F\u0641\u0639\u0629 \u0627\u0644\u0639\u0631\u0628\u0648\u0646 \u0627\u0644\u0645\u0627\u0644\u064A\u0629 (\u0627\u0644\u0645\u0628\u0644\u063A \u0627\u0644\u0645\u0633\u062F\u062F \u0623\u0643\u0628\u0631 \u0645\u0646 \u0635\u0641\u0631).",
        code: "DEPOSIT_NOT_RECORDED"
      });
      return;
    }
    const html = generateBookingPdfHtml(booking, print === "true");
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    if (download === "true") {
      res.setHeader("Content-Disposition", `attachment; filename="Celebre-Confirmation-${booking.bookingCode}.html"`);
    }
    res.send(html);
  } catch (err) {
    console.error("Error generating client booking PDF:", err);
    res.status(500).json({ error: err.message || "\u062A\u0639\u0630\u0631 \u0625\u0635\u062F\u0627\u0631 \u0625\u064A\u0635\u0627\u0644 \u062A\u0623\u0643\u064A\u062F \u0627\u0644\u062D\u062C\u0632" });
  }
});
apiRouter.post("/admin/auth/login", async (req, res) => {
  try {
    const { username, password } = req.body;
    if (!username || !password) {
      res.status(400).json({ error: "\u064A\u0631\u062C\u0649 \u0625\u062F\u062E\u0627\u0644 \u0627\u0633\u0645 \u0627\u0644\u0645\u0633\u062A\u062E\u062F\u0645 \u0648\u0643\u0644\u0645\u0629 \u0627\u0644\u0645\u0631\u0648\u0631" });
      return;
    }
    const user = await db.verifyAdmin(username, password);
    if (!user) {
      res.status(401).json({ error: "\u0627\u0633\u0645 \u0627\u0644\u0645\u0633\u062A\u062E\u062F\u0645 \u0623\u0648 \u0643\u0644\u0645\u0629 \u0627\u0644\u0645\u0631\u0648\u0631 \u063A\u064A\u0631 \u0635\u062D\u064A\u062D\u0629" });
      return;
    }
    const { token, sessionId, session } = createAdminSession(user, res);
    res.json({
      success: true,
      token,
      sessionId,
      user
    });
  } catch (err) {
    res.status(500).json({ error: err.message || "\u062E\u0637\u0623 \u0623\u062B\u0646\u0627\u0621 \u062A\u0633\u062C\u064A\u0644 \u0627\u0644\u062F\u062E\u0648\u0644" });
  }
});
apiRouter.post("/admin/auth/logout", (req, res) => {
  let sessionId = req.sessionId;
  const authHeader = req.headers.authorization;
  let token = authHeader && authHeader.startsWith("Bearer ") ? authHeader.split(" ")[1] : void 0;
  if (!token && req.cookies && req.cookies.celebre_admin_session) {
    token = req.cookies.celebre_admin_session;
  }
  if (token) {
    try {
      const decoded = jwt2.decode(token);
      if (decoded && decoded.sessionId) {
        sessionId = decoded.sessionId;
      }
    } catch {
    }
  }
  if (sessionId) {
    revokeAdminSession(sessionId, res);
  } else if (res && typeof res.clearCookie === "function") {
    res.clearCookie("celebre_admin_session", { path: "/" });
  }
  res.json({
    success: true,
    message: "\u062A\u0645 \u062A\u0633\u062C\u064A\u0644 \u0627\u0644\u062E\u0631\u0648\u062C \u0628\u0646\u062C\u0627\u062D \u0648\u0625\u0644\u063A\u0627\u0621 \u0627\u0644\u062C\u0644\u0633\u0629 \u0639\u0644\u0649 \u0627\u0644\u062E\u0627\u062F\u0645"
  });
});
apiRouter.post("/admin/auth/change-password", requireAuth, async (req, res) => {
  try {
    const { currentPassword, newPassword, confirmPassword } = req.body;
    if (!currentPassword || !newPassword || !confirmPassword) {
      res.status(400).json({ error: "\u064A\u0631\u062C\u0649 \u0625\u062F\u062E\u0627\u0644 \u0643\u0644\u0645\u0629 \u0627\u0644\u0645\u0631\u0648\u0631 \u0627\u0644\u062D\u0627\u0644\u064A\u0629 \u0648\u0643\u0644\u0645\u0629 \u0627\u0644\u0645\u0631\u0648\u0631 \u0627\u0644\u062C\u062F\u064A\u062F\u0629 \u0648\u062A\u0623\u0643\u064A\u062F\u0647\u0627" });
      return;
    }
    if (newPassword !== confirmPassword) {
      res.status(400).json({ error: "\u0643\u0644\u0645\u0629 \u0627\u0644\u0645\u0631\u0648\u0631 \u0627\u0644\u062C\u062F\u064A\u062F\u0629 \u063A\u064A\u0631 \u0645\u062A\u0637\u0627\u0628\u0642\u0629 \u0645\u0639 \u0627\u0644\u062A\u0623\u0643\u064A\u062F" });
      return;
    }
    if (newPassword.length < 8) {
      res.status(400).json({ error: "\u064A\u062C\u0628 \u0623\u0646 \u062A\u062A\u0643\u0648\u0646 \u0643\u0644\u0645\u0629 \u0627\u0644\u0645\u0631\u0648\u0631 \u0627\u0644\u062C\u062F\u064A\u062F\u0629 \u0645\u0646 8 \u0623\u062D\u0631\u0641 \u0639\u0644\u0649 \u0627\u0644\u0623\u0642\u0644" });
      return;
    }
    if (currentPassword === newPassword) {
      res.status(400).json({ error: "\u0643\u0644\u0645\u0629 \u0627\u0644\u0645\u0631\u0648\u0631 \u0627\u0644\u062C\u062F\u064A\u062F\u0629 \u064A\u062C\u0628 \u0623\u0646 \u062A\u0643\u0648\u0646 \u0645\u062E\u062A\u0644\u0641\u0629 \u0639\u0646 \u0643\u0644\u0645\u0629 \u0627\u0644\u0645\u0631\u0648\u0631 \u0627\u0644\u062D\u0627\u0644\u064A\u0629" });
      return;
    }
    const username = req.user.username;
    const verified = await db.verifyAdmin(username, currentPassword);
    if (!verified) {
      res.status(400).json({ error: "\u0643\u0644\u0645\u0629 \u0627\u0644\u0645\u0631\u0648\u0631 \u0627\u0644\u062D\u0627\u0644\u064A\u0629 \u063A\u064A\u0631 \u0635\u062D\u064A\u062D\u0629" });
      return;
    }
    const salt = bcrypt2.genSaltSync(10);
    const newPasswordHash = bcrypt2.hashSync(newPassword, salt);
    await db.updateAdminPassword(username, newPasswordHash, req.user.name || req.user.username);
    revokeAllUserSessions(req.user.id, res);
    res.json({
      success: true,
      message: "\u062A\u0645 \u062A\u062D\u062F\u064A\u062B \u0643\u0644\u0645\u0629 \u0627\u0644\u0645\u0631\u0648\u0631 \u0628\u0646\u062C\u0627\u062D. \u062A\u0645 \u0625\u0644\u063A\u0627\u0621 \u062C\u0645\u064A\u0639 \u0627\u0644\u062C\u0644\u0633\u0627\u062A \u0627\u0644\u0642\u062F\u064A\u0645\u0629 \u0639\u0644\u0649 \u0627\u0644\u062E\u0627\u062F\u0645\u060C \u064A\u0631\u062C\u0649 \u062A\u0633\u062C\u064A\u0644 \u0627\u0644\u062F\u062E\u0648\u0644 \u0645\u062C\u062F\u062F\u0627\u064B \u0628\u0643\u0644\u0645\u0629 \u0627\u0644\u0645\u0631\u0648\u0631 \u0627\u0644\u062C\u062F\u064A\u062F\u0629."
    });
  } catch (err) {
    res.status(500).json({ error: err.message || "\u062D\u062F\u062B \u062E\u0637\u0623 \u0623\u062B\u0646\u0627\u0621 \u062A\u063A\u064A\u064A\u0631 \u0643\u0644\u0645\u0629 \u0627\u0644\u0645\u0631\u0648\u0631" });
  }
});
apiRouter.get("/admin/auth/me", requireAuth, (req, res) => {
  res.json({ user: req.user });
});
var recoveryRateBuckets = /* @__PURE__ */ new Map();
var usedRecoveryTokens = /* @__PURE__ */ new Set();
var recoveryOtpAttempts = /* @__PURE__ */ new Map();
function checkRecoveryRateLimit(key, maxRequests, windowMs = 15 * 60 * 1e3) {
  const now = Date.now();
  const bucket = recoveryRateBuckets.get(key);
  if (!bucket || now > bucket.resetAt) {
    recoveryRateBuckets.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (bucket.count >= maxRequests) {
    return false;
  }
  bucket.count += 1;
  return true;
}
function timingSafeHashEqual(a, b) {
  const hashA = crypto5.createHash("sha256").update(a).digest();
  const hashB = crypto5.createHash("sha256").update(b).digest();
  return crypto5.timingSafeEqual(hashA, hashB);
}
apiRouter.get("/admin/auth/recovery-options", (_req, res) => {
  const configuredKey = (process.env.ADMIN_RECOVERY_KEY || "").trim();
  res.json({
    recoveryKeyConfigured: configuredKey.length >= 8,
    metaWhatsAppConfigured: isMetaAutomatedConfigured()
  });
});
apiRouter.post("/admin/auth/request-reset", async (req, res) => {
  try {
    const rawUsername = typeof req.body?.username === "string" ? req.body.username.trim() : "";
    if (!rawUsername || rawUsername.length > 120) {
      res.status(400).json({ error: "\u064A\u0631\u062C\u0649 \u0625\u062F\u062E\u0627\u0644 \u0627\u0633\u0645 \u0627\u0644\u0645\u0633\u062A\u062E\u062F\u0645 \u0623\u0648 \u0627\u0644\u0628\u0631\u064A\u062F \u0627\u0644\u0625\u0644\u0643\u062A\u0631\u0648\u0646\u064A \u0623\u0648\u0644\u0627\u064B" });
      return;
    }
    const clientIp = req.headers["x-forwarded-for"]?.split(",")[0]?.trim() || req.ip || "unknown";
    if (!checkRecoveryRateLimit(`req:${clientIp}:${rawUsername.toLowerCase()}`, 5, 15 * 60 * 1e3)) {
      res.status(429).json({ error: "\u062A\u0645 \u062A\u062C\u0627\u0648\u0632 \u0627\u0644\u062D\u062F \u0627\u0644\u0623\u0642\u0635\u0649 \u0644\u0637\u0644\u0628\u0627\u062A \u0627\u0644\u0627\u0633\u062A\u0631\u062F\u0627\u062F. \u064A\u0631\u062C\u0649 \u0627\u0644\u0645\u062D\u0627\u0648\u0644\u0629 \u0628\u0639\u062F 15 \u062F\u0642\u064A\u0642\u0629." });
      return;
    }
    const user = await db.findAdminUser(rawUsername);
    const jti = crypto5.randomUUID();
    const otp = crypto5.randomBytes(5).toString("hex").toUpperCase();
    const otpHmac = crypto5.createHmac("sha256", JWT_SECRET).update(`${otp}:${jti}`).digest("hex");
    let deliveredViaWhatsApp = false;
    if (user) {
      console.info(
        `[ADMIN_PASSWORD_RESET] Username: ${user.username} | One-Time Recovery Code: ${otp} | Valid for 10 minutes (jti=${jti})`
      );
      deliveredViaWhatsApp = await sendAdminRecoveryOtpViaMeta(user.username, otp);
      await db.addAuditLog({
        bookingId: "",
        bookingCode: "ADMIN_AUTH",
        action: "\u0637\u0644\u0628 \u0627\u0633\u062A\u0631\u062F\u0627\u062F \u0643\u0644\u0645\u0629 \u0645\u0631\u0648\u0631 \u0627\u0644\u0625\u062F\u0627\u0631\u064A",
        performedBy: user.username,
        details: `\u062A\u0645 \u0625\u0635\u062F\u0627\u0631 \u0631\u0645\u0632 \u062A\u062D\u0642\u0642 \u0645\u0624\u0642\u062A \u0644\u0627\u0633\u062A\u0631\u062F\u0627\u062F \u0643\u0644\u0645\u0629 \u0645\u0631\u0648\u0631 \u0627\u0644\u062D\u0633\u0627\u0628 (${user.username})${deliveredViaWhatsApp ? " \u0648\u0625\u0631\u0633\u0627\u0644\u0647 \u0639\u0628\u0631 WhatsApp API" : " \u0641\u064A \u0633\u062C\u0644 \u0627\u0644\u062E\u0627\u062F\u0645 \u0627\u0644\u0622\u0645\u0646"}.`
      });
    }
    const challengeToken = jwt2.sign(
      {
        purpose: "admin_password_reset",
        username: user ? user.username : rawUsername,
        jti,
        otpHmac
      },
      JWT_SECRET,
      { expiresIn: "10m" }
    );
    res.json({
      success: true,
      challengeToken,
      expiresInSeconds: 600,
      deliveredViaWhatsApp,
      message: "\u0625\u0630\u0627 \u0643\u0627\u0646 \u0627\u0644\u062D\u0633\u0627\u0628 \u0645\u0633\u062C\u0644\u0627\u064B\u060C \u0641\u0642\u062F \u062A\u0645 \u0625\u0635\u062F\u0627\u0631 \u0631\u0645\u0632 \u0627\u0633\u062A\u0631\u062F\u0627\u062F \u0635\u0627\u0644\u062D \u0644\u0645\u062F\u0629 10 \u062F\u0642\u0627\u0626\u0642 \u0641\u064A \u0633\u062C\u0644 \u0627\u0644\u062E\u0627\u062F\u0645 \u0627\u0644\u0622\u0645\u0646 (Server Logs)" + (isMetaAutomatedConfigured() ? " \u0648\u0625\u0631\u0633\u0627\u0644\u0647 \u0625\u0644\u0649 \u0648\u0627\u062A\u0633\u0627\u0628 \u0627\u0644\u0625\u062F\u0627\u0631\u0629." : ".")
    });
  } catch (err) {
    logServerError(err, "admin.auth.requestReset");
    res.status(500).json({ error: "\u062A\u0639\u0630\u0631 \u0645\u0639\u0627\u0644\u062C\u0629 \u0637\u0644\u0628 \u0627\u0633\u062A\u0631\u062F\u0627\u062F \u0643\u0644\u0645\u0629 \u0627\u0644\u0645\u0631\u0648\u0631" });
  }
});
apiRouter.post("/admin/auth/reset-password", async (req, res) => {
  try {
    const rawUsername = typeof req.body?.username === "string" ? req.body.username.trim() : "";
    const method = req.body?.method === "recovery_key" ? "recovery_key" : "server_otp";
    const recoveryCode = typeof req.body?.recoveryCode === "string" ? req.body.recoveryCode.trim() : "";
    const challengeToken = typeof req.body?.challengeToken === "string" ? req.body.challengeToken.trim() : "";
    const newPassword = typeof req.body?.newPassword === "string" ? req.body.newPassword : "";
    const confirmPassword = typeof req.body?.confirmPassword === "string" ? req.body.confirmPassword : "";
    if (!rawUsername || !recoveryCode || !newPassword || !confirmPassword) {
      res.status(400).json({ error: "\u064A\u0631\u062C\u0649 \u0627\u0633\u062A\u0643\u0645\u0627\u0644 \u062C\u0645\u064A\u0639 \u0627\u0644\u062D\u0642\u0648\u0644 \u0627\u0644\u0645\u0637\u0644\u0648\u0628\u0629" });
      return;
    }
    if (newPassword !== confirmPassword) {
      res.status(400).json({ error: "\u0643\u0644\u0645\u0629 \u0627\u0644\u0645\u0631\u0648\u0631 \u0627\u0644\u062C\u062F\u064A\u062F\u0629 \u063A\u064A\u0631 \u0645\u062A\u0637\u0627\u0628\u0642\u0629 \u0645\u0639 \u0627\u0644\u062A\u0623\u0643\u064A\u062F" });
      return;
    }
    if (newPassword.length < 8 || newPassword.length > 128) {
      res.status(400).json({ error: "\u064A\u062C\u0628 \u0623\u0646 \u062A\u062A\u0643\u0648\u0646 \u0643\u0644\u0645\u0629 \u0627\u0644\u0645\u0631\u0648\u0631 \u0627\u0644\u062C\u062F\u064A\u062F\u0629 \u0645\u0646 8 \u0625\u0644\u0649 128 \u062D\u0631\u0641\u0627\u064B" });
      return;
    }
    const clientIp = req.headers["x-forwarded-for"]?.split(",")[0]?.trim() || req.ip || "unknown";
    if (!checkRecoveryRateLimit(`reset:${clientIp}`, 10, 15 * 60 * 1e3)) {
      res.status(429).json({ error: "\u062A\u0645 \u062A\u062C\u0627\u0648\u0632 \u0639\u062F\u062F \u0645\u062D\u0627\u0648\u0644\u0627\u062A \u0625\u0639\u0627\u062F\u0629 \u0627\u0644\u062A\u0639\u064A\u064A\u0646 \u0627\u0644\u0645\u0633\u0645\u0648\u062D \u0628\u0647\u0627. \u064A\u0631\u062C\u0649 \u0627\u0644\u0627\u0646\u062A\u0638\u0627\u0631 15 \u062F\u0642\u064A\u0642\u0629." });
      return;
    }
    if (method === "recovery_key") {
      const configuredKey = (process.env.ADMIN_RECOVERY_KEY || "").trim();
      if (configuredKey.length < 8) {
        res.status(400).json({
          error: "\u0645\u0641\u062A\u0627\u062D \u0627\u0644\u0627\u0633\u062A\u0631\u062F\u0627\u062F \u0627\u0644\u0633\u0631\u064A (ADMIN_RECOVERY_KEY) \u063A\u064A\u0631 \u0645\u0636\u0628\u0648\u0637 \u0639\u0644\u0649 \u0627\u0644\u062E\u0627\u062F\u0645. \u0627\u0633\u062A\u062E\u062F\u0645 \u062E\u064A\u0627\u0631 \u0631\u0645\u0632 \u0627\u0644\u062A\u062D\u0642\u0642 \u0627\u0644\u0645\u0624\u0642\u062A \u0645\u0646 \u0633\u062C\u0644 \u0627\u0644\u062E\u0627\u062F\u0645."
        });
        return;
      }
      if (!timingSafeHashEqual(recoveryCode, configuredKey)) {
        res.status(401).json({ error: "\u0645\u0641\u062A\u0627\u062D \u0627\u0644\u0627\u0633\u062A\u0631\u062F\u0627\u062F \u0627\u0644\u0633\u0631\u064A \u063A\u064A\u0631 \u0635\u062D\u064A\u062D" });
        return;
      }
    } else {
      if (!challengeToken) {
        res.status(400).json({ error: "\u064A\u0631\u062C\u0649 \u0637\u0644\u0628 \u0631\u0645\u0632 \u0627\u0644\u0627\u0633\u062A\u0631\u062F\u0627\u062F \u0627\u0644\u0645\u0624\u0642\u062A \u0623\u0648\u0644\u0627\u064B \u0642\u0628\u0644 \u0625\u0639\u0627\u062F\u0629 \u0627\u0644\u062A\u0639\u064A\u064A\u0646" });
        return;
      }
      let decoded;
      try {
        decoded = jwt2.verify(challengeToken, JWT_SECRET);
      } catch {
        res.status(401).json({ error: "\u0627\u0646\u062A\u0647\u062A \u0635\u0644\u0627\u062D\u064A\u0629 \u0631\u0645\u0632 \u0627\u0644\u0627\u0633\u062A\u0631\u062F\u0627\u062F \u0623\u0648 \u0623\u0646\u0647 \u063A\u064A\u0631 \u0635\u0627\u0644\u062D\u060C \u064A\u0631\u062C\u0649 \u0637\u0644\u0628 \u0631\u0645\u0632 \u062C\u062F\u064A\u062F" });
        return;
      }
      if (!decoded || decoded.purpose !== "admin_password_reset" || !decoded.jti || !decoded.otpHmac) {
        res.status(401).json({ error: "\u0637\u0644\u0628 \u0627\u0633\u062A\u0631\u062F\u0627\u062F \u063A\u064A\u0631 \u0635\u0627\u0644\u062D" });
        return;
      }
      if (usedRecoveryTokens.has(decoded.jti)) {
        res.status(401).json({ error: "\u062A\u0645 \u0627\u0633\u062A\u062E\u062F\u0627\u0645 \u0631\u0645\u0632 \u0627\u0644\u0627\u0633\u062A\u0631\u062F\u0627\u062F \u0647\u0630\u0627 \u0645\u0633\u0628\u0642\u0627\u064B \u0623\u0648 \u062A\u0645 \u0625\u0628\u0637\u0627\u0644\u0647\u060C \u064A\u0631\u062C\u0649 \u0637\u0644\u0628 \u0631\u0645\u0632 \u062C\u062F\u064A\u062F" });
        return;
      }
      const attempts = recoveryOtpAttempts.get(decoded.jti) || 0;
      if (attempts >= 5) {
        usedRecoveryTokens.add(decoded.jti);
        res.status(429).json({ error: "\u062A\u0645 \u0627\u0633\u062A\u0646\u0641\u0627\u062F \u0645\u062D\u0627\u0648\u0644\u0627\u062A \u0625\u062F\u062E\u0627\u0644 \u0627\u0644\u0631\u0645\u0632\u060C \u064A\u0631\u062C\u0649 \u0637\u0644\u0628 \u0631\u0645\u0632 \u0627\u0633\u062A\u0631\u062F\u0627\u062F \u062C\u062F\u064A\u062F" });
        return;
      }
      const expectedHmac = crypto5.createHmac("sha256", JWT_SECRET).update(`${recoveryCode.toUpperCase()}:${decoded.jti}`).digest("hex");
      if (!timingSafeHashEqual(expectedHmac, String(decoded.otpHmac))) {
        recoveryOtpAttempts.set(decoded.jti, attempts + 1);
        res.status(401).json({ error: "\u0631\u0645\u0632 \u0627\u0644\u0627\u0633\u062A\u0631\u062F\u0627\u062F \u0627\u0644\u0645\u0624\u0642\u062A \u063A\u064A\u0631 \u0635\u062D\u064A\u062D" });
        return;
      }
      const userCheck = await db.findAdminUser(rawUsername);
      if (!userCheck || userCheck.username.toLowerCase() !== String(decoded.username).toLowerCase()) {
        res.status(401).json({ error: "\u0628\u064A\u0627\u0646\u0627\u062A \u0627\u0644\u062D\u0633\u0627\u0628 \u0644\u0627 \u062A\u0637\u0627\u0628\u0642 \u0637\u0644\u0628 \u0627\u0644\u0627\u0633\u062A\u0631\u062F\u0627\u062F" });
        return;
      }
      usedRecoveryTokens.add(decoded.jti);
    }
    const user = await db.findAdminUser(rawUsername);
    if (!user) {
      res.status(404).json({ error: "\u062A\u0639\u0630\u0631 \u0627\u0644\u0639\u062B\u0648\u0631 \u0639\u0644\u0649 \u062D\u0633\u0627\u0628 \u0627\u0644\u0625\u062F\u0627\u0631\u0629 \u0627\u0644\u0645\u0637\u0644\u0648\u0628" });
      return;
    }
    const salt = bcrypt2.genSaltSync(10);
    const newPasswordHash = bcrypt2.hashSync(newPassword, salt);
    const updated = await db.updateAdminPassword(
      user.username,
      newPasswordHash,
      `\u0627\u0633\u062A\u0631\u062F\u0627\u062F \u0643\u0644\u0645\u0629 \u0627\u0644\u0645\u0631\u0648\u0631 (${method === "recovery_key" ? "\u0645\u0641\u062A\u0627\u062D \u0627\u0644\u0627\u0633\u062A\u0631\u062F\u0627\u062F" : "\u0631\u0645\u0632 \u0627\u0644\u062A\u062D\u0642\u0642 \u0627\u0644\u0645\u0624\u0642\u062A"})`
    );
    if (!updated) {
      res.status(500).json({ error: "\u062A\u0639\u0630\u0631 \u062A\u062D\u062F\u064A\u062B \u0643\u0644\u0645\u0629 \u0627\u0644\u0645\u0631\u0648\u0631 \u0641\u064A \u0642\u0627\u0639\u062F\u0629 \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A" });
      return;
    }
    revokeAllUserSessions(user.id, res);
    res.json({
      success: true,
      username: user.username,
      message: "\u062A\u0645 \u0625\u0639\u0627\u062F\u0629 \u062A\u0639\u064A\u064A\u0646 \u0643\u0644\u0645\u0629 \u0627\u0644\u0645\u0631\u0648\u0631 \u0628\u0646\u062C\u0627\u062D \u0648\u0625\u0644\u063A\u0627\u0621 \u062C\u0645\u064A\u0639 \u0627\u0644\u062C\u0644\u0633\u0627\u062A \u0627\u0644\u0633\u0627\u0628\u0642\u0629. \u064A\u0645\u0643\u0646\u0643 \u0627\u0644\u0622\u0646 \u062A\u0633\u062C\u064A\u0644 \u0627\u0644\u062F\u062E\u0648\u0644 \u0628\u0643\u0644\u0645\u0629 \u0627\u0644\u0645\u0631\u0648\u0631 \u0627\u0644\u062C\u062F\u064A\u062F\u0629."
    });
  } catch (err) {
    logServerError(err, "admin.auth.resetPassword");
    res.status(500).json({ error: err.message || "\u062D\u062F\u062B \u062E\u0637\u0623 \u0623\u062B\u0646\u0627\u0621 \u0625\u0639\u0627\u062F\u0629 \u062A\u0639\u064A\u064A\u0646 \u0643\u0644\u0645\u0629 \u0627\u0644\u0645\u0631\u0648\u0631" });
  }
});
apiRouter.get("/admin/meals", requireAuth, async (req, res) => {
  try {
    const isSuperOrAdmin = req.user?.role === "super_admin" || req.user?.role === "admin";
    const includeArchived = req.query.includeArchived === "true";
    const meals = await db.getMeals(isSuperOrAdmin);
    const filtered = includeArchived ? meals : meals.filter((m) => m.isActive !== false);
    const sorted = [...filtered].sort((a, b) => a.code.localeCompare(b.code, void 0, { numeric: true }));
    res.json(sorted);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});
apiRouter.put("/admin/meals/:id", requireAuth, requireRole(["super_admin", "admin"]), async (req, res) => {
  try {
    const { id } = req.params;
    const { distributorPrice, factoryPrice, ingredients, name, isActive } = req.body;
    const updated = await db.updateMeal(id, {
      distributorPrice: distributorPrice !== void 0 ? Number(distributorPrice) : void 0,
      factoryPrice: factoryPrice !== void 0 ? Number(factoryPrice) : void 0,
      ingredients,
      name,
      isActive
    }, req.user?.name || "\u0627\u0644\u0625\u062F\u0627\u0631\u0629");
    if (!updated) {
      res.status(404).json({ error: "\u0627\u0644\u0648\u062C\u0628\u0629 \u063A\u064A\u0631 \u0645\u0648\u062C\u0648\u062F\u0629" });
      return;
    }
    res.json({ success: true, meal: updated });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});
apiRouter.get("/admin/bookings", requireAuth, async (req, res) => {
  try {
    const { status, search } = req.query;
    const bookings = await db.getBookings({
      status: status ? String(status) : void 0,
      search: search ? String(search) : void 0
    });
    if (req.user?.role === "factory") {
      const sanitized = bookings.map((b) => {
        const { totalDistributorPrice, profitMargin, paidAmount, remainingAmount, items, ...rest } = b;
        return {
          ...rest,
          items: items.map((it) => {
            const { baseDistributorPrice, unitDistributorPrice, totalDistributorPrice: tdp, ...kitchenItem } = it;
            return kitchenItem;
          })
        };
      });
      res.json(sanitized);
      return;
    }
    res.json(bookings);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});
apiRouter.get("/admin/bookings/:id", requireAuth, async (req, res) => {
  try {
    const { id } = req.params;
    const booking = await db.getBookingById(id);
    if (!booking) {
      res.status(404).json({ error: "\u0627\u0644\u062D\u062C\u0632 \u063A\u064A\u0631 \u0645\u0648\u062C\u0648\u062F" });
      return;
    }
    if (req.user?.role === "factory") {
      const { totalDistributorPrice, profitMargin, paidAmount, remainingAmount, items, ...rest } = booking;
      res.json({
        ...rest,
        items: items.map((it) => {
          const { baseDistributorPrice, unitDistributorPrice, totalDistributorPrice: tdp, ...kitchenItem } = it;
          return kitchenItem;
        })
      });
      return;
    }
    res.json(booking);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});
apiRouter.get("/admin/bookings/:id/pdf", requireAuth, requireRole(["super_admin", "admin"]), async (req, res) => {
  try {
    const { id } = req.params;
    const { download, print } = req.query;
    const booking = await db.getBookingById(id);
    if (!booking) {
      res.status(404).json({ error: "\u0627\u0644\u062D\u062C\u0632 \u063A\u064A\u0631 \u0645\u0648\u062C\u0648\u062F" });
      return;
    }
    const eligibleStatuses = ["CONFIRMED", "IN_PRODUCTION", "READY_FOR_DELIVERY", "DELIVERED", "COMPLETED"];
    if (!eligibleStatuses.includes(booking.status)) {
      res.status(400).json({
        error: `\u0644\u0627 \u064A\u0645\u0643\u0646 \u0625\u0635\u062F\u0627\u0631 \u0625\u064A\u0635\u0627\u0644 \u062A\u0623\u0643\u064A\u062F \u0627\u0644\u062D\u062C\u0632 \u0627\u0644\u0631\u0633\u0645\u064A \u0644\u0623\u0646 \u0627\u0644\u062D\u062C\u0632 \u062D\u0627\u0644\u064A\u0627\u064B \u0641\u064A \u062D\u0627\u0644\u0629 (${booking.status}). \u064A\u0634\u062A\u0631\u0637 \u062A\u0623\u0643\u064A\u062F \u0648\u0627\u0639\u062A\u0645\u0627\u062F \u0627\u0644\u062D\u062C\u0632 \u0623\u0648\u0644\u0627\u064B.`,
        code: "BOOKING_NOT_CONFIRMED"
      });
      return;
    }
    const verifiedDeposit = Number(booking.paidAmount) || 0;
    if (verifiedDeposit <= 0) {
      res.status(400).json({
        error: "\u0644\u0627 \u064A\u0645\u0643\u0646 \u0625\u0635\u062F\u0627\u0631 \u0625\u064A\u0635\u0627\u0644 \u062A\u0623\u0643\u064A\u062F \u0627\u0644\u062D\u062C\u0632 \u0627\u0644\u0631\u0633\u0645\u064A \u0625\u0644\u0627 \u0628\u0639\u062F \u062A\u0633\u062C\u064A\u0644 \u062F\u0641\u0639\u0629 \u0627\u0644\u0639\u0631\u0628\u0648\u0646 \u0627\u0644\u0645\u0627\u0644\u064A\u0629 (\u0627\u0644\u0645\u0628\u0644\u063A \u0627\u0644\u0645\u0633\u062F\u062F \u0623\u0643\u0628\u0631 \u0645\u0646 \u0635\u0641\u0631).",
        code: "DEPOSIT_NOT_RECORDED"
      });
      return;
    }
    const html = generateBookingPdfHtml(booking, print === "true");
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    if (download === "true") {
      res.setHeader("Content-Disposition", `attachment; filename="Celebre-Client-Confirmation-${booking.bookingCode}.html"`);
    }
    res.send(html);
  } catch (err) {
    console.error("Error generating admin client booking PDF:", err);
    res.status(500).json({ error: err.message || "\u062A\u0639\u0630\u0631 \u0625\u0635\u062F\u0627\u0631 \u0625\u064A\u0635\u0627\u0644 \u062A\u0623\u0643\u064A\u062F \u0627\u0644\u062D\u062C\u0632" });
  }
});
apiRouter.patch("/admin/bookings/:id", requireAuth, requireRole(["super_admin", "admin"]), async (req, res) => {
  try {
    const { id } = req.params;
    const { status, statusNotes, ...otherUpdates } = req.body;
    let updated = null;
    if (status) {
      updated = await db.updateBookingStatus(id, status, req.user?.name || req.user?.username || "\u0627\u0644\u0625\u062F\u0627\u0631\u0629", statusNotes);
    }
    if (Object.keys(otherUpdates).length > 0) {
      updated = await db.updateBooking(id, otherUpdates, req.user?.name || req.user?.username || "\u0627\u0644\u0625\u062F\u0627\u0631\u0629");
    }
    if (!updated) {
      res.status(404).json({ error: "\u0627\u0644\u062D\u062C\u0632 \u063A\u064A\u0631 \u0645\u0648\u062C\u0648\u062F" });
      return;
    }
    res.json({ success: true, booking: updated });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});
apiRouter.post("/admin/bookings/:id/status", requireAuth, requireRole(["super_admin", "admin"]), async (req, res) => {
  try {
    const { id } = req.params;
    const { status, statusNotes } = req.body;
    if (!status) {
      res.status(400).json({ error: "\u064A\u0631\u062C\u0649 \u062A\u062D\u062F\u064A\u062F \u062D\u0627\u0644\u0629 \u0627\u0644\u062D\u062C\u0632 \u0627\u0644\u062C\u062F\u064A\u062F\u0629" });
      return;
    }
    const updated = await db.updateBookingStatus(
      id,
      status,
      req.user?.name || req.user?.username || "\u0627\u0644\u0625\u062F\u0627\u0631\u0629",
      statusNotes
    );
    res.json({ success: true, booking: updated });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});
apiRouter.post("/admin/bookings/:id/payments", requireAuth, requireRole(["super_admin", "admin"]), async (req, res) => {
  try {
    const { id } = req.params;
    const { amount, method, date, notes, receiptNumber, allowOverpayment, bookingId, bookingCode } = req.body || {};
    const targetId = (id || bookingId || bookingCode || "").trim();
    if (!targetId || targetId === "undefined" || targetId === "null") {
      res.status(400).json({ error: "\u064A\u0631\u062C\u0649 \u062A\u0642\u062F\u064A\u0645 \u0645\u0639\u0631\u0651\u0641 \u0623\u0648 \u0643\u0648\u062F \u0627\u0644\u062D\u062C\u0632 \u0644\u062A\u0633\u062C\u064A\u0644 \u0627\u0644\u062F\u0641\u0639\u0629" });
      return;
    }
    if (!amount || Number(amount) <= 0) {
      res.status(400).json({ error: "\u0642\u064A\u0645\u0629 \u0627\u0644\u062F\u0641\u0639\u0629 \u064A\u062C\u0628 \u0623\u0646 \u062A\u0643\u0648\u0646 \u0623\u0643\u0628\u0631 \u0645\u0646 \u0627\u0644\u0635\u0641\u0631" });
      return;
    }
    const result = await db.addPayment({
      bookingId: bookingId || targetId,
      bookingCode: bookingCode || (targetId.startsWith("CLB-") ? targetId : void 0),
      amount: Number(amount),
      method: method || "cash",
      date,
      notes,
      receiptNumber,
      allowOverpayment: Boolean(allowOverpayment)
    }, req.user?.name || req.user?.username || "\u0627\u0644\u0625\u062F\u0627\u0631\u0629");
    res.json({ success: true, payment: result.payment, booking: result.booking });
  } catch (err) {
    const sanitized = logServerError(err, "POST /admin/bookings/:id/payments");
    res.status(400).json({ error: sanitized.errorMessage || err.message || "\u062D\u062F\u062B \u062E\u0637\u0623 \u0623\u062B\u0646\u0627\u0621 \u062A\u0633\u062C\u064A\u0644 \u0627\u0644\u062F\u0641\u0639\u0629" });
  }
});
apiRouter.post("/admin/payments/:id/cancel", requireAuth, requireRole(["super_admin", "admin"]), async (req, res) => {
  try {
    const { id } = req.params;
    const { reason } = req.body;
    if (!reason || !reason.trim()) {
      res.status(400).json({ error: "\u064A\u0631\u062C\u0649 \u062A\u0642\u062F\u064A\u0645 \u0633\u0628\u0628 \u0625\u0644\u063A\u0627\u0621 \u0623\u0648 \u0639\u0643\u0633 \u0627\u0644\u062F\u0641\u0639\u0629 \u0627\u0644\u0645\u0627\u0644\u064A\u0629 \u0644\u062A\u0648\u062B\u064A\u0642\u0647\u0627 \u0641\u064A \u0633\u062C\u0644 \u0627\u0644\u062A\u062F\u0642\u064A\u0642" });
      return;
    }
    const result = await db.cancelPayment(
      id,
      reason.trim(),
      req.user?.name || req.user?.username || "\u0627\u0644\u0625\u062F\u0627\u0631\u0629"
    );
    res.json({ success: true, payment: result.payment, booking: result.booking });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});
apiRouter.get("/admin/bookings/:id/factory-preview", requireAuth, requireRole(["super_admin", "admin"]), async (req, res) => {
  try {
    const { id } = req.params;
    const preview = await db.getFactoryOrderPreview(id);
    res.json({ success: true, preview });
  } catch (err) {
    res.status(404).json({ error: err.message || "\u0641\u0634\u0644 \u0627\u0633\u062A\u0631\u062C\u0627\u0639 \u0645\u0639\u0627\u064A\u0646\u0629 \u0623\u0645\u0631 \u0627\u0644\u0645\u0635\u0646\u0639" });
  }
});
apiRouter.post("/admin/bookings/:id/factory-order", requireAuth, requireRole(["super_admin", "admin"]), async (req, res) => {
  try {
    const { id } = req.params;
    const { forceNewVersion } = req.body || {};
    const factoryOrder = await db.createFactoryOrder(id, req.user?.name || "\u0627\u0644\u0625\u062F\u0627\u0631\u0629", { forceNewVersion });
    res.json({ success: true, factoryOrder });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});
apiRouter.put("/admin/bookings/:id", requireAuth, requireRole(["super_admin", "admin"]), async (req, res) => {
  try {
    const { id } = req.params;
    const updated = await db.updateBookingByAdmin(id, req.body, req.user?.name || req.user?.username || "\u0627\u0644\u0625\u062F\u0627\u0631\u0629");
    res.json({ success: true, booking: updated });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});
apiRouter.post("/admin/bookings/:id/confirm", requireAuth, requireRole(["super_admin", "admin"]), async (req, res) => {
  try {
    const { id } = req.params;
    const confirmed = await db.confirmBooking(id, req.user?.name || req.user?.username || "\u0627\u0644\u0625\u062F\u0627\u0631\u0629");
    res.json({ success: true, booking: confirmed });
  } catch (err) {
    res.status(400).json({ error: err.message || "\u0641\u0634\u0644 \u062A\u0623\u0643\u064A\u062F \u0627\u0644\u062D\u062C\u0632" });
  }
});
apiRouter.post("/admin/bookings/:id/factory-order/whatsapp", requireAuth, requireRole(["super_admin", "admin"]), async (req, res) => {
  try {
    const { id } = req.params;
    const { factoryPhone, forceNewVersion, kitchenInstructions } = req.body || {};
    const booking = await db.getBookingById(id);
    if (!booking) {
      res.status(404).json({ error: "\u0627\u0644\u062D\u062C\u0632 \u063A\u064A\u0631 \u0645\u0648\u062C\u0648\u062F" });
      return;
    }
    if (booking.totalMealsCount < 50) {
      res.status(400).json({
        error: `\u0644\u0627 \u064A\u0645\u0643\u0646 \u062A\u062C\u0647\u064A\u0632 \u0637\u0644\u0628 \u0627\u0644\u0645\u0635\u0646\u0639 \u0644\u062D\u062C\u0632 \u064A\u0642\u0644 \u0625\u062C\u0645\u0627\u0644\u064A \u0648\u062C\u0628\u0627\u062A\u0647 \u0639\u0646 50 \u0648\u062C\u0628\u0629 (\u0627\u0644\u0639\u062F\u062F \u0627\u0644\u062D\u0627\u0644\u064A: ${booking.totalMealsCount} \u0648\u062C\u0628\u0629). \u064A\u0631\u062C\u0649 \u0645\u0631\u0627\u062C\u0639\u0629 \u0648\u062A\u0639\u062F\u064A\u0644 \u0643\u0645\u064A\u0627\u062A \u0627\u0644\u062D\u062C\u0632 \u0625\u0644\u0649 50 \u0648\u062C\u0628\u0629 \u0641\u0623\u0643\u062B\u0631 \u0623\u0648\u0644\u0627\u064B.`
      });
      return;
    }
    let factoryOrder = booking.factoryOrders && booking.factoryOrders.length > 0 ? booking.factoryOrders[booking.factoryOrders.length - 1] : null;
    if (!factoryOrder || forceNewVersion) {
      factoryOrder = await db.createFactoryOrder(id, req.user?.name || "\u0627\u0644\u0625\u062F\u0627\u0631\u0629", { forceNewVersion: Boolean(forceNewVersion) });
    }
    if (kitchenInstructions) {
      factoryOrder.packagingNotes = `${factoryOrder.packagingNotes || ""} - \u062A\u0639\u0644\u064A\u0645\u0627\u062A \u0627\u0644\u0645\u0637\u0628\u062E: ${kitchenInstructions}`.trim();
    }
    const phoneToUse = factoryPhone || CELEBRE_CONFIG.whatsappNumber;
    const { messageText, whatsappUrl } = buildFactoryWhatsAppMessage(factoryOrder, booking, phoneToUse);
    res.json({
      success: true,
      factoryOrder,
      messageText,
      whatsappUrl,
      factoryPhone: phoneToUse
    });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});
apiRouter.post("/admin/factory-orders/:id/confirm-sent", requireAuth, requireRole(["super_admin", "admin"]), async (req, res) => {
  try {
    const { id } = req.params;
    const order = await db.confirmFactoryOrderSent(id, req.user?.name || "\u0627\u0644\u0625\u062F\u0627\u0631\u0629");
    res.json({ success: true, factoryOrder: order });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});
apiRouter.put("/admin/bookings/:id/test-edit", requireAuth, requireRole(["super_admin", "admin"]), async (req, res) => {
  try {
    const { id } = req.params;
    const updated = await db.updateTestBooking(id, req.body, req.user?.name || "\u0627\u0644\u0625\u062F\u0627\u0631\u0629");
    res.json({ success: true, booking: updated });
  } catch (err) {
    res.status(403).json({ error: err.message });
  }
});
apiRouter.delete("/admin/bookings/:id/test-delete", requireAuth, requireRole(["super_admin", "admin"]), async (req, res) => {
  try {
    const { id } = req.params;
    const result = await db.deleteTestBooking(id, req.user?.name || "\u0627\u0644\u0625\u062F\u0627\u0631\u0629");
    res.json({ success: true, message: `\u062A\u0645 \u062D\u0630\u0641 \u0627\u0644\u062D\u062C\u0632 \u0627\u0644\u062A\u062C\u0631\u064A\u0628\u064A ${result.bookingCode} \u0628\u0646\u062C\u0627\u062D` });
  } catch (err) {
    res.status(403).json({ error: err.message });
  }
});
apiRouter.delete("/admin/bookings/:id/cancelled", requireAuth, requireRole(["super_admin", "admin"]), async (req, res) => {
  try {
    const { id } = req.params;
    const result = await db.deleteCancelledBooking(id, req.user?.name || req.user?.username || "\u0627\u0644\u0625\u062F\u0627\u0631\u0629");
    res.json({ success: true, message: result.message, bookingCode: result.bookingCode });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});
apiRouter.post("/admin/bookings/bulk-delete-cancelled", requireAuth, requireRole(["super_admin", "admin"]), async (req, res) => {
  try {
    const { bookingIds } = req.body || {};
    if (!Array.isArray(bookingIds) || bookingIds.length === 0) {
      res.status(400).json({ error: "\u064A\u0631\u062C\u0649 \u062A\u062D\u062F\u064A\u062F \u0642\u0627\u0626\u0645\u0629 \u0645\u0639\u0631\u0651\u0641\u0627\u062A \u0627\u0644\u062D\u062C\u0648\u0632\u0627\u062A \u0627\u0644\u0645\u0644\u063A\u0627\u0629 \u0627\u0644\u0645\u0637\u0644\u0648\u0628 \u062D\u0630\u0641\u0647\u0627" });
      return;
    }
    const result = await db.deleteBatchCancelledBookings(bookingIds, req.user?.name || req.user?.username || "\u0627\u0644\u0625\u062F\u0627\u0631\u0629");
    res.json(result);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});
apiRouter.get("/admin/database/inventory", requireAuth, requireRole(["super_admin", "admin"]), async (req, res) => {
  try {
    const inventory = await db.getDatabaseInventory();
    res.json(inventory);
  } catch (err) {
    res.status(500).json({ error: err.message || "\u0641\u0634\u0644 \u0641\u062D\u0635 \u0642\u0627\u0639\u062F\u0629 \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A" });
  }
});
apiRouter.post("/admin/test-bookings/clean", requireAuth, requireRole(["super_admin", "admin"]), async (req, res) => {
  try {
    const { bookingIds } = req.body || {};
    if (!Array.isArray(bookingIds) || bookingIds.length === 0) {
      res.status(400).json({ error: "\u064A\u0631\u062C\u0649 \u062A\u062D\u062F\u064A\u062F \u0642\u0627\u0626\u0645\u0629 \u0645\u0639\u0631\u0641\u0627\u062A \u0627\u0644\u062D\u062C\u0648\u0632\u0627\u062A \u0627\u0644\u062A\u062C\u0631\u064A\u0628\u064A\u0629 \u0627\u0644\u0645\u0637\u0644\u0648\u0628 \u062D\u0630\u0641\u0647\u0627 \u0646\u0647\u0627\u0626\u064A\u0627\u064B" });
      return;
    }
    const result = await db.deleteBookingsPermanently(bookingIds, req.user?.name || req.user?.username || "\u0627\u0644\u0625\u062F\u0627\u0631\u0629");
    res.json(result);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});
apiRouter.delete("/admin/bookings/:id", requireAuth, requireRole(["super_admin", "admin"]), async (req, res) => {
  try {
    const { id } = req.params;
    const { reason } = req.body || {};
    const performer = req.user?.name || req.user?.username || "\u0627\u0644\u0625\u062F\u0627\u0631\u0629";
    const auditPerformer = reason ? `${performer} (\u0627\u0644\u0633\u0628\u0628: ${reason.trim()})` : performer;
    const result = await db.deleteBookingsPermanently([id], auditPerformer);
    if (result.skipped.length > 0 && result.deletedCount === 0) {
      res.status(400).json({ error: result.skipped[0].reason });
      return;
    }
    res.json({ success: true, message: `\u062A\u0645 \u062D\u0630\u0641 \u0627\u0644\u062D\u062C\u0632 \u0648\u0623\u0631\u0634\u0641\u0629 \u0633\u062C\u0644\u0627\u062A\u0647 \u0628\u0646\u062C\u0627\u062D`, deletedCodes: result.deletedCodes });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});
apiRouter.delete("/admin/bookings/:id/force-test", requireAuth, requireRole(["super_admin", "admin"]), async (req, res) => {
  try {
    const { id } = req.params;
    const result = await db.deleteBookingsPermanently([id], req.user?.name || req.user?.username || "\u0627\u0644\u0625\u062F\u0627\u0631\u0629");
    if (result.skipped.length > 0 && result.deletedCount === 0) {
      res.status(400).json({ error: result.skipped[0].reason });
      return;
    }
    res.json({ success: true, message: `\u062A\u0645 \u062D\u0630\u0641 \u0627\u0644\u062D\u062C\u0632 \u0628\u0646\u062C\u0627\u062D`, deletedCodes: result.deletedCodes });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});
apiRouter.get("/admin/factory-orders", requireAuth, async (req, res) => {
  try {
    const orders = await db.getFactoryOrders();
    if (req.user?.role === "factory") {
      const sanitized = orders.map((fo) => {
        const { factoryCostTotal, ...safeOrder } = fo;
        return {
          ...safeOrder,
          items: safeOrder.items.map((it) => {
            const { unitFactoryPrice, totalFactoryPrice, ...kitchenItem } = it;
            return kitchenItem;
          })
        };
      });
      res.json(sanitized);
      return;
    }
    res.json(orders);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});
apiRouter.put("/admin/factory-orders/:id", requireAuth, requireRole(["super_admin", "admin"]), async (req, res) => {
  try {
    const { id } = req.params;
    const body = req.body || {};
    if (body.paymentChanges !== void 0 && (typeof body.paymentChanges !== "object" || body.paymentChanges === null)) {
      res.status(400).json({ error: "\u0635\u064A\u063A\u0629 \u062A\u0639\u062F\u064A\u0644\u0627\u062A \u0627\u0644\u062F\u0641\u0639\u0627\u062A (paymentChanges) \u063A\u064A\u0631 \u0635\u0627\u0644\u062D\u0629" });
      return;
    }
    const updated = await db.updateFactoryOrder(id, body, req.user?.name || req.user?.username || "\u0627\u0644\u0625\u062F\u0627\u0631\u0629");
    res.json({ success: true, factoryOrder: updated });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});
apiRouter.patch("/admin/factory-orders/:id/status", requireAuth, async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    const updated = await db.updateFactoryOrderStatus(id, status, req.user?.name || "\u0627\u0644\u0645\u0635\u0646\u0639");
    if (!updated) {
      res.status(404).json({ error: "\u0623\u0645\u0631 \u0627\u0644\u0645\u0635\u0646\u0639 \u063A\u064A\u0631 \u0645\u0648\u062C\u0648\u062F" });
      return;
    }
    res.json({ success: true, factoryOrder: updated });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});
apiRouter.get("/admin/factory-orders/:id", requireAuth, async (req, res) => {
  try {
    const { id } = req.params;
    const order = await db.getFactoryOrderById(id);
    if (!order) {
      res.status(404).json({ error: "\u0623\u0645\u0631 \u0627\u0644\u0645\u0635\u0646\u0639 \u063A\u064A\u0631 \u0645\u0648\u062C\u0648\u062F" });
      return;
    }
    if (req.user?.role === "factory") {
      const { factoryCostTotal, paidToFactoryAmount, remainingToFactoryAmount, paymentStatus, ...safeOrder } = order;
      res.json(safeOrder);
      return;
    }
    res.json(order);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});
apiRouter.get("/admin/factory-orders/:id/payments", requireAuth, requireRole(["super_admin", "admin"]), async (req, res) => {
  try {
    const { id } = req.params;
    const payments = await db.getFactoryPayments(id);
    res.json(payments);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});
apiRouter.post("/admin/factory-orders/:id/payments", requireAuth, requireRole(["super_admin", "admin"]), async (req, res) => {
  try {
    const { id } = req.params;
    const { amount, method, paymentType, date, notes, receiptNumber } = req.body || {};
    const numAmount = Number(amount);
    if (!Number.isFinite(numAmount) || numAmount <= 0) {
      res.status(400).json({ error: "\u0642\u064A\u0645\u0629 \u062F\u0641\u0639\u0629 \u0627\u0644\u0645\u0635\u0646\u0639 \u064A\u062C\u0628 \u0623\u0646 \u062A\u0643\u0648\u0646 \u0631\u0642\u0645\u0627\u064B \u0623\u0643\u0628\u0631 \u0645\u0646 \u0627\u0644\u0635\u0641\u0631" });
      return;
    }
    const result = await db.addFactoryPayment(
      {
        factoryOrderId: id,
        amount: numAmount,
        method: method || "cash",
        paymentType,
        date,
        notes,
        receiptNumber
      },
      req.user?.name || req.user?.username || "\u0627\u0644\u0625\u062F\u0627\u0631\u0629"
    );
    res.json({ success: true, payment: result.payment, factoryOrder: result.factoryOrder });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});
apiRouter.put("/admin/factory-payments/:id", requireAuth, requireRole(["super_admin", "admin"]), async (req, res) => {
  try {
    const { id } = req.params;
    const { amount, method, paymentType, date, notes, receiptNumber } = req.body || {};
    let parsedAmount;
    if (amount !== void 0) {
      parsedAmount = Number(amount);
      if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
        res.status(400).json({ error: "\u0642\u064A\u0645\u0629 \u0627\u0644\u062F\u0641\u0639\u0629 \u0627\u0644\u0645\u0639\u062F\u0644\u0629 \u064A\u062C\u0628 \u0623\u0646 \u062A\u0643\u0648\u0646 \u0631\u0642\u0645\u0627\u064B \u0623\u0643\u0628\u0631 \u0645\u0646 \u0627\u0644\u0635\u0641\u0631" });
        return;
      }
    }
    const result = await db.updateFactoryPayment(
      id,
      {
        amount: parsedAmount,
        method,
        paymentType,
        date,
        notes,
        receiptNumber
      },
      req.user?.name || req.user?.username || "\u0627\u0644\u0625\u062F\u0627\u0631\u0629"
    );
    res.json({ success: true, payment: result.payment, factoryOrder: result.factoryOrder });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});
apiRouter.delete("/admin/factory-payments/:id", requireAuth, requireRole(["super_admin", "admin"]), async (req, res) => {
  try {
    const { id } = req.params;
    const { reason } = req.body || {};
    const result = await db.deleteFactoryPayment(
      id,
      req.user?.name || req.user?.username || "\u0627\u0644\u0625\u062F\u0627\u0631\u0629",
      reason || "\u062D\u0630\u0641 \u062F\u0641\u0639\u0629 \u0645\u0633\u062C\u0644\u0629 \u0628\u0627\u0644\u062E\u0637\u0623"
    );
    res.json({ success: true, message: "\u062A\u0645 \u062D\u0630\u0641 \u062F\u0641\u0639\u0629 \u0627\u0644\u0645\u0635\u0646\u0639 \u0628\u0646\u062C\u0627\u062D", factoryOrder: result.factoryOrder });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});
apiRouter.get("/admin/stats", requireAuth, requireRole(["super_admin", "admin"]), async (req, res) => {
  try {
    const stats = await db.getStats();
    res.json(stats);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});
apiRouter.get("/admin/audit-logs", requireAuth, requireRole(["super_admin", "admin"]), async (req, res) => {
  try {
    const { bookingId } = req.query;
    const logs = await db.getAuditLogs(bookingId ? String(bookingId) : void 0);
    res.json(logs);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});
apiRouter.post("/admin/system/migrate", requireAuth, requireRole(["super_admin"]), async (req, res) => {
  try {
    const stats = await runSafeMigration();
    res.json({ success: true, stats });
  } catch (err) {
    res.status(500).json({ error: err?.message || "\u0641\u0634\u0644 \u062A\u0646\u0641\u064A\u0630 \u0627\u0644\u062A\u0631\u062D\u064A\u0644" });
  }
});
apiRouter.get("/admin/system/rls-status", requireAuth, requireRole(["super_admin", "admin"]), async (req, res) => {
  try {
    const client = getPrismaClient();
    if (!client) {
      res.json({
        enabled: false,
        storageMode: "resilient_storage",
        message: "\u0627\u0644\u0646\u0638\u0627\u0645 \u064A\u0639\u0645\u0644 \u0628\u0648\u0636\u0639 \u0627\u0644\u062A\u062E\u0632\u064A\u0646 \u0627\u0644\u0645\u0631\u0646 (data/db.json). RLS \u0645\u0641\u0639\u0644 \u0639\u0644\u0649 \u0628\u064A\u0626\u0629 Supabase PostgreSQL."
      });
      return;
    }
    const report = await getRlsStatusReport(client);
    res.json({
      enabled: report.allSecured,
      ...report
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});
apiRouter.post("/admin/system/apply-rls", requireAuth, requireRole(["super_admin"]), async (req, res) => {
  try {
    const client = getPrismaClient();
    if (!client) {
      res.status(400).json({ error: "\u0642\u0627\u0639\u062F\u0629 \u0628\u064A\u0627\u0646\u0627\u062A PostgreSQL \u063A\u064A\u0631 \u0645\u062A\u0635\u0644\u0629 \u062D\u0627\u0644\u064A\u0627\u064B" });
      return;
    }
    const result = await ensureRlsSecurity(client);
    const report = await getRlsStatusReport(client);
    res.json({ success: result.success, result, report });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// src/server/api.ts
var app = express();
app.use(cors({ origin: true, credentials: true }));
app.use(cookieParser());
app.use(
  express.json({
    verify: (req, _res, buf) => {
      req.rawBody = buf;
    }
  })
);
app.use((req, res, next) => {
  const queryPath = typeof req.query.__path === "string" ? req.query.__path : null;
  const forwardedUri = req.headers["x-forwarded-uri"] || req.headers["x-matched-path"];
  if (queryPath) {
    req.url = `/${queryPath.replace(/^\//, "")}`;
  } else if (forwardedUri && forwardedUri.startsWith("/api")) {
    req.url = forwardedUri.replace(/^\/api/, "") || "/";
  } else if (req.url.startsWith("/api")) {
    req.url = req.url.replace(/^\/api/, "") || "/";
  }
  next();
});
app.use("/api", apiRouter);
app.use(apiRouter);
app.use((req, res) => {
  res.status(404).json({
    success: false,
    error: `\u0627\u0644\u0645\u0633\u0627\u0631 \u0627\u0644\u0645\u0637\u0644\u0648\u0628 \u063A\u064A\u0631 \u0645\u0648\u062C\u0648\u062F: ${req.method} ${req.originalUrl || req.url}`
  });
});
app.use((err, req, res, _next) => {
  const sanitized = logServerError(err, `Express.GlobalError.${req.method}.${req.url}`);
  const status = typeof err.status === "number" && err.status >= 400 && err.status < 600 ? err.status : 500;
  res.status(status).json({
    success: false,
    error: sanitized.errorMessage || "\u062D\u062F\u062B \u062E\u0637\u0623 \u0641\u064A \u0627\u0644\u062E\u0627\u062F\u0645 \u0623\u062B\u0646\u0627\u0621 \u0645\u0639\u0627\u0644\u062C\u0629 \u0627\u0644\u0637\u0644\u0628",
    code: sanitized.errorCode
  });
});
process.on("unhandledRejection", (reason) => {
  logServerError(reason, "Process.UnhandledRejection");
});
process.on("uncaughtException", (err) => {
  logServerError(err, "Process.UncaughtException");
});
var api_default = app;
function handler(req, res) {
  return app(req, res);
}
export {
  api_default as default,
  handler
};
