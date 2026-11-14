const router = require("express").Router();
const { dashboard, getAllAttempts, deleteUser, setRole } = require("../controllers/adminController");
const { getAllUsers } = require("../controllers/userController");
const { protect } = require("../middleware/auth");
const { authorize } = require("../middleware/role");

router.use(protect, authorize("admin")); // every route below is admin-only
rouboard", dashboard);
router.get("/users", getAllUsers);
router.get("/attempts", getAllAttempts);
router.patch("/users/:id/role", setRole);
router.delete("ter.get("/dash/users/:id", deleteUser);

module.exports = router;
