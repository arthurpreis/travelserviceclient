sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/ui/model/json/JSONModel",
    "sap/m/MessageBox",
    "sap/m/MessageToast",
], (Controller, JSONModel, MessageBox, MessageToast) => {
    "use strict";

    return Controller.extend("training.travelserviceclient.controller.Travel", {
        _oSelectedTravelContext: undefined,

        onInit() {
            // const router = this.getOwnerComponent().getRouter();
            // router.getRoute("RouteTravel").attachPatternMatched(this.onPatternMatched, this);
            const oViewModel = new JSONModel({
                hasSelection: false,
                showHint: true,
                loadedText: "",
                editMode: false,
                showValidation: false,
                validationMessage: ""
            });

            const oDraftModel = new JSONModel({
                travelNumber: "",
                destination: "",
                description: "",
                startDate: "",
                endDate: "",
                status: "",
                totalPrice: "",
                currency: "",
                customer: ""
            })

            this.getView().setModel(oDraftModel, "draft")
            this.getView().setModel(oViewModel, "view");
        },

        onQueryChange: function () {
            this._applyServerQuery();
        },

        _applyServerQuery: function () {
            const sDestination = this.byId("destinationSearch")
                .getValue()
                .trim();
            const sStatus = this.byId("statusSelect").getSelectedKey();
            const sOrderBy = this.byId("sortSelect").getSelectedKey();
            const aFilters = [];

            if (sStatus !== "All") {
                aFilters.push("status eq '" + sStatus + "'");
            }

            if (sDestination) {
                // OData string literals escape an apostrophe by doubling it.
                const sSafeDestination = sDestination.replaceAll("'", "''");
                function capitalizeFirstLetter(s) {
                    return String(s[0]).toUpperCase() + String(s).slice(1).toLowerCase();
                }
                aFilters.push(
                    "contains(destination,'" +
                    capitalizeFirstLetter(sSafeDestination) + "')"
                );
            }

            // The previously selected row may disappear after filtering.
            this.byId("detailPanel").setBindingContext(null);
            const oViewModel = this.getView().getModel("view");
            oViewModel.setProperty("/hasSelection", false);
            oViewModel.setProperty("/showHint", true);

            const oListBinding = this.byId("travelList")
                .getBinding("items");

            // Changing OData V4 binding parameters triggers a fresh read.
            // undefined REMOVES the $filter when all filters are cleared.
            oListBinding.changeParameters({
                "$filter": aFilters.length ? aFilters.join(" and ") : undefined,
                "$orderby": sOrderBy
            });

        },

        onReset: function () {
            this.byId("destinationSearch").setValue("");
            this.byId("statusSelect").setSelectedKey("All");
            this.byId("sortSelect").setSelectedKey("travelNumber asc");
            this._applyServerQuery();
        },

        onTravelPress: function (oEvent) {
            this._oSelectedTravelContext = oEvent.getSource().getBindingContext();

            // Give the detail Panel the SAME entity context as the row.
            // Its relative bindings now resolve to this Booking.

            const oViewModel = this.getView().getModel("view");
            const oDraftModel = this.getView().getModel("draft");


            oViewModel.setProperty("/hasSelection", true);
            oViewModel.setProperty("/showHint", false);

            const oTravel = oEvent.getSource().getBindingContext().getObject();

            oDraftModel.setData({
                travelNumber: oTravel.travelNumber,
                destination: oTravel.destination,
                description: oTravel.description,
                startDate: oTravel.startDate,
                endDate: oTravel.endDate,
                status: oTravel.status,
                totalPrice: oTravel.totalPrice,
                currency: oTravel.currency,
                customer: oTravel.customer.name
            });

            this._clearValidation();

                oViewModel.editMode = false;
            this._changeFormMode(this, oViewModel.editMode)

        },

        _emptyForm: function () {
            this.getView().getModel("draft").setData({
                travelNumber: "",
                destination: "",
                description: "",
                startDate: "",
                endDate: "",
                status: "Open",
                totalPrice: 0,
                currency: "",
                customer: ""
            });
            this._clearValidation();
        },

        _setFieldState: function (sId, bValid, sMessage) {
            const oControl = this.byId(sId);
            oControl.setValueState(bValid ? "None" : "Error");
            oControl.setValueStateText(bValid ? "" : sMessage);
        },

        _clearValidation: function () {
            [
                "destinationInput",
                "descriptionInput",
                "startDatePicker",
                "endDatePicker",
                "statusInput",
                "totalPriceInput",
                "customerNameInput"
            ].forEach((sId) => this._setFieldState(sId, true, ""));

            const oViewModel = this.getView().getModel("view");
            oViewModel.setProperty("/showValidation", false);
            oViewModel.setProperty("/validationMessage", "");
        },

        _validateForm: function () {
            const oDraftModel = this.getView().getModel("draft");
            const sDestination = oDraftModel.getProperty("/destination").trim();
            const sDescription = oDraftModel.getProperty("/description").trim();
            const sStartDate = this.byId("startDatePicker").getValue();
            const sEndDate = this.byId("endDatePicker").getValue();
            const sStatus = this.byId("statusInput").getSelectedKey();
            const sTotalPrice = this.byId("totalPriceInput").getValue();
            const sCustomer = oDraftModel.getProperty("/customer").trim();
            const oStartDate = this.byId("startDatePicker").getDateValue();
            const oEndDate = this.byId("endDatePicker").getDateValue();
            const oToday = new Date();
            oToday.setHours(0, 0, 0, 0);
            const oStartDateOnly = oStartDate && new Date(
                oStartDate.getFullYear(),
                oStartDate.getMonth(),
                oStartDate.getDate()
            );
            const nTotalPrice = Number(sTotalPrice);
            const aErrors = [];

            const bDestinationValid = Boolean(sDestination);
            this._setFieldState(
                "destinationInput",
                bDestinationValid,
                "Destination is required."
            );
            if (!bDestinationValid) {
                aErrors.push("Enter a destination.");
            }

            const bDescriptionValid = Boolean(sDescription);
            this._setFieldState(
                "descriptionInput",
                bDescriptionValid,
                "Description is required."
            );
            if (!bDescriptionValid) {
                aErrors.push("Enter a description.");
            }

            const bStartDateValid = Boolean(
                sStartDate && oStartDate && oStartDateOnly >= oToday
            );
            this._setFieldState(
                "startDatePicker",
                bStartDateValid,
                "Start date must be today or later."
            );
            if (!bStartDateValid) {
                aErrors.push("Start date must be today or later.");
            }

            let bEndDateValid = Boolean(sEndDate && oEndDate);
            if (bStartDateValid && bEndDateValid && oEndDate < oStartDate) {
                bEndDateValid = false;
            }
            this._setFieldState(
                "endDatePicker",
                bEndDateValid,
                "End date must be valid and not earlier than the start date."
            );
            if (!bEndDateValid) {
                aErrors.push("Enter an end date on or after the start date.");
            }

            const bStatusValid = Boolean(sStatus);
            this._setFieldState(
                "statusInput",
                bStatusValid,
                "Travel status is required."
            );
            if (!bStatusValid) {
                aErrors.push("Select a travel status.");
            }

            const bTotalPriceValid = Number.isFinite(nTotalPrice) && nTotalPrice >= 0;
            this._setFieldState(
                "totalPriceInput",
                bTotalPriceValid,
                "Total price must be zero or a positive number."
            );
            if (!bTotalPriceValid) {
                aErrors.push("Enter a total price of zero or more.");
            }

            const bCustomerValid = Boolean(sCustomer);
            this._setFieldState(
                "customerNameInput",
                bCustomerValid,
                "Customer is required."
            );
            if (!bCustomerValid) {
                aErrors.push("Enter a customer.");
            }

            const oViewModel = this.getView().getModel("view");
            oViewModel.setProperty("/showValidation", aErrors.length > 0);
            oViewModel.setProperty("/validationMessage", aErrors.join(" "));

            return aErrors.length === 0;
        },

        _changeFormMode(controller, bMode) {
            controller.byId("destinationInput").setProperty("editable", bMode)
            controller.byId("descriptionInput").setProperty("editable", bMode)
            controller.byId("startDatePicker").setProperty("editable", bMode)
            controller.byId("endDatePicker").setProperty("editable", bMode)
            controller.byId("statusInput").setProperty("editable", bMode)
            controller.byId("totalPriceInput").setProperty("editable", bMode)
            controller.byId("customerNameInput").setProperty("editable", bMode)

            controller.byId("saveButton").setProperty("visible", bMode)
        },

        onEdit: function (oEvent) {
            const oViewModel = this.getView().getModel("view")
            oViewModel.editMode = true;
            this._changeFormMode(this, oViewModel.editMode)
            this.byId("destinationInput").focus()
        },

        onSave: async function () {
            if (!this._validateForm()) {
                return;
            }

            const oDraftModel = this.getView().getModel("draft")
            const oViewModel = this.getView().getModel("view");
            const oContext = this._oSelectedTravelContext;

            if (oContext) {
                [
                    "destination",
                    "description",
                    "startDate",
                    "endDate",
                    "status",
                    "totalPrice",
                    "currency"
                ].forEach((sProperty) => {
                    oContext.setProperty(
                        sProperty,
                        oDraftModel.getProperty("/" + sProperty)
                    );
                });
                this._applyServerQuery()
                MessageToast.show("Travel updated")
            } else {
                this._oSelectedTravelContext = null;
                const oDraft = this.getView().getModel("draft").getData();
                console.log("AAAAAAA")
                const newTravelNumber = await this.getNewTravelNumber();
                const oData = {
                    travelNumber: newTravelNumber,
                    description: oDraft.description.trim(),
                    destination: oDraft.destination.trim(),
                    startDate: oDraft.startDate,
                    endDate: oDraft.endDate,
                    totalPrice: Number(oDraft.totalPrice).toFixed(2),
                    currency: oDraft.currency || "EUR",
                    status: oDraft.status || "Open"
                };

                const oListBinding = this.byId("travelList").getBinding("items");

                if (!oListBinding) {
                    MessageBox.error("The travel list is not ready yet.");
                    return;
                }

                try {
                    const oCreatedContext = oListBinding.create(oData);
                    await oCreatedContext.created();
                    this._applyServerQuery();
                    MessageToast.show("Travel added");
                } catch (oError) {
                    MessageBox.error("Travel could not be added: " + oError.message);
                    return;
                }
            }
            oViewModel.editMode = false;
            this._changeFormMode(this, oViewModel.editMode)
        },

        onAddTravel: function () {
            const oViewModel = this.getView().getModel("view")
            this._oSelectedTravelContext = null;
            this._emptyForm()
            oViewModel.setProperty("/hasSelection", true);
            oViewModel.setProperty("/showHint", false);

            oViewModel.editMode = true;
            this._changeFormMode(this, oViewModel.editMode)
            this.byId("destinationInput").focus()
        },

        getNewTravelNumber: async function () {
            const oListBinding = this.byId("travelList")
                .getBinding("items");

            const aContexts = await oListBinding.requestContexts(0, Infinity);
            const iHighestNumber = aContexts.reduce((iHighest, oContext) => {
                const sTravelNumber = oContext.getProperty("travelNumber");
                const oMatch = /^TR-(1\d{3})$/.exec(sTravelNumber || "");

                return oMatch
                    ? Math.max(iHighest, Number(oMatch[1]))
                    : iHighest;
            }, 999);

            return `TR-${String(iHighestNumber + 1).padStart(4, "0")}`;
        },

        onDeleteTravel: function (oEvent) {
            const oItem = oEvent.getParameter("listItem");
            const oContext = this._oSelectedTravelContext;
            const sNumber = oContext.getProperty("travelNumber");

            // For this exercise, delete only records you created yourself.
            MessageBox.confirm("Delete Travel " + sNumber + "?", {
                onClose: async (sAction) => {
                    if (sAction !== MessageBox.Action.OK) {
                        return;
                    }

                    try {
                        if (this.byId("detailPanel").getBindingContext() === oContext) {
                            this.byId("detailPanel").setBindingContext(null);
                            this.getView().getModel("ui")
                                .setProperty("/hasSelection", false);
                        }

                        await oContext.delete("$direct");
                        MessageToast.show("Travel deleted");
                    } catch (oError) {
                        MessageBox.error("Delete failed: " + oError.message);
                    }
                }
            });
        }
    });
});
