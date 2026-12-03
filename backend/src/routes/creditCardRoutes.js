const express = require('express');
const router = express.Router();


const {
    createCreditCard,
    getCreditCards,
    updateCreditCard,
    updateCreditCardStatus,
    getCreditCardFinancialSummary,
    getCreditCardInvoices,
    getCreditCardInvoiceDetails,
} = require('../controllers/creditCardController');

const { protect } = require('../middleware/authMiddleware');

router.use(protect);

router.post('/', createCreditCard);
router.get('/', getCreditCards);

router.get('/:id/summary', getCreditCardFinancialSummary);
router.get('/:id/invoices', getCreditCardInvoices);
router.get('/:id/invoices/:invoiceId', getCreditCardInvoiceDetails);


router.put('/:id/status', updateCreditCardStatus);
router.put('/:id', updateCreditCard);

module.exports = router;
