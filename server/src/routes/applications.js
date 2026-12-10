const express = require('express');
const controller = require('../controllers/applicationController');
const { validate, validateObjectId } = require('../middleware/validate');
const {
  createSchema,
  updateSchema,
  listQuerySchema,
} = require('../validation/application');

const router = express.Router();

router.get('/', validate(listQuerySchema, 'query'), controller.list);

// /stats must be registered before /:id so it is not captured as an id.
router.get('/stats', controller.stats);

router.post('/', validate(createSchema), controller.create);

router.get('/:id', validateObjectId, controller.getOne);
router.patch('/:id', validateObjectId, validate(updateSchema), controller.update);
router.delete('/:id', validateObjectId, controller.remove);

module.exports = router;
